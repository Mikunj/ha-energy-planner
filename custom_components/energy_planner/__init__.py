"""Energy Planner: tariff and battery plans you edit in a friendly UI.

Every plan is a config subentry with its own device and its own sensors, so any number of plans can be in use at
once (two houses, two inverters, the place you're moving to) and each Energy dashboard or automation points at the
plan it wants. The plan details live in one storage file, keyed by subentry id; the subentry holds the name.
"""
from __future__ import annotations

import copy
import logging
from datetime import datetime
from pathlib import Path
from types import MappingProxyType
from typing import Any

import voluptuous as vol

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.loader import async_get_integration
from homeassistant.util import dt as dt_util, slugify

from . import tariff
from .const import (
    CONF_COPY_FROM,
    CONF_CURRENCY,
    CONF_LEGACY,
    CONF_SIDEBAR,
    CONF_TEMPLATE,
    DOMAIN,
    JS_FILE,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL,
    PLANS_KEY,
    SIGNAL_UPDATE,
    STATIC_URL,
    STORAGE_KEY,
    STORAGE_VERSION,
    SUBENTRY_PLAN,
)

_LOGGER = logging.getLogger(__name__)
PLATFORMS = ["sensor", "binary_sensor"]
_JS_URL = "js_url"  # key in hass.data[DOMAIN]


def unique_name(name: str | None, taken: set[str]) -> str:
    name = (name or "My plan").strip() or "My plan"
    out, n = name, 2
    while out in taken:
        out, n = f"{name} ({n})", n + 1
    return out


class Planner:
    """One plan: works out what is happening right now. Its entities live on their own device."""

    def __init__(self, hass: HomeAssistant, plan_id: str, prefix: str, plan: dict[str, Any], currency: str) -> None:
        self.hass = hass
        self.plan_id = plan_id  # the subentry id
        self.prefix = prefix  # unique-id and device prefix (the config entry id for the plan an older version made)
        self.plan = plan
        self.currency = currency
        self.snap: dict[str, Any] = {}
        # Export top-ups with a kWh cap: the meter reading when each window opened, and the kWh used so far.
        self._cap_base: dict[str, float] = {}
        self.caps: dict[str, dict[str, Any]] = {}
        self.refresh()

    @property
    def title(self) -> str:
        return self.plan["name"]

    @property
    def signal(self) -> str:
        return f"{SIGNAL_UPDATE}_{self.plan_id}"

    def _meter(self, entity_id: str) -> float | None:
        state = self.hass.states.get(entity_id)
        try:
            return float(state.state) if state is not None else None
        except (TypeError, ValueError):
            return None

    def _bonus_allowed(self, now: datetime) -> set[str]:
        """Ids of export top-ups that still pay: window open and, when capped, kWh left in this window."""
        caps: dict[str, dict[str, Any]] = {}
        open_ids = {x["id"] for x in tariff.active_bonuses(self.plan, now)}
        allowed = set(open_ids)
        for x in self.plan["extras"]:
            if x["type"] != "export_bonus" or not x.get("cap_kwh"):
                continue
            if x["id"] not in open_ids:
                self._cap_base.pop(x["id"], None)  # window closed: the count starts again next time
                continue
            reading = self._meter(x["cap_sensor"]) if x.get("cap_sensor") else None
            if reading is None:
                caps[x["id"]] = {"counting": False, "used": None, "remaining": None}
                continue
            base = self._cap_base.get(x["id"])
            if base is None or reading < base:  # first look in this window, or a daily meter reset
                base = self._cap_base[x["id"]] = reading if base is None else 0.0
            used = max(reading - base, 0.0)
            remaining = max(x["cap_kwh"] - used, 0.0)
            caps[x["id"]] = {"counting": True, "used": round(used, 3), "remaining": round(remaining, 3)}
            if remaining <= 0:
                allowed.discard(x["id"])
        self.caps = caps
        return allowed

    def refresh(self, now: datetime | None = None) -> None:
        now = now or dt_util.now()
        self.snap = {
            "now": now,
            "price": tariff.price_state(self.plan, now, self._bonus_allowed(now)),
            "battery": tariff.battery_state(self.plan, now),
            "credit": tariff.credit_active(self.plan, now),
            "bonus_open": bool(tariff.active_bonuses(self.plan, now)),
        }

    def set_plan(self, plan: dict[str, Any]) -> None:
        self.plan = plan
        self._cap_base.clear()
        self.refresh()
        async_dispatcher_send(self.hass, self.signal)


class Hub:
    """All plans of the integration, the storage file and the per-minute clock."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, store: Store, planners: dict[str, Planner]) -> None:
        self.hass = hass
        self.entry = entry
        self.store = store
        self.planners = planners
        self.self_reload = False  # set while this code changes subentries and reloads on its own
        self.options = dict(entry.options)
        self._unsub = None

    def signature(self) -> list[tuple[str, str]]:
        return [(pid, p.title) for pid, p in self.planners.items()]

    @callback
    def start(self) -> None:
        self._unsub = async_track_time_change(self.hass, self._tick, second=0)

    @callback
    def stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None

    @callback
    def _tick(self, now: datetime) -> None:
        now = dt_util.as_local(now)
        for p in self.planners.values():
            p.refresh(now)
            async_dispatcher_send(self.hass, p.signal)

    async def persist(self) -> None:
        await self.store.async_save({"plans": {pid: p.plan for pid, p in self.planners.items()}})

    def get(self, plan_id: str | None = None, device_id: str | None = None) -> Planner | None:
        """The plan a message is about. An id that matches nothing is None, never "the first plan"."""
        if device_id:
            dev = dr.async_get(self.hass).async_get(device_id)
            prefixes = {i[1] for i in dev.identifiers if i[0] == DOMAIN} if dev else set()
            return next((p for p in self.planners.values() if p.prefix in prefixes), None)
        if plan_id:
            return self.planners.get(plan_id)
        return next(iter(self.planners.values()), None)

    def names(self, exclude: str | None = None) -> set[str]:
        return {p.title for pid, p in self.planners.items() if pid != exclude}

    def _entities(self, p: Planner) -> dict[str, str | None]:
        reg = er.async_get(self.hass)
        return {
            "buy": reg.async_get_entity_id("sensor", DOMAIN, f"{p.prefix}_import_price"),
            "sell": reg.async_get_entity_id("sensor", DOMAIN, f"{p.prefix}_export_price"),
        }

    def payload(self, p: Planner) -> dict[str, Any]:
        """Everything the panel and card need for one plan, JSON-safe. The front end draws the day itself."""
        now = p.snap["now"]
        bat = p.snap["battery"]
        return {
            "plan": p.plan,
            "plan_id": p.plan_id,
            "plans": [{"id": pid, "name": x.title, "entities": self._entities(x)} for pid, x in self.planners.items()],
            "currency": p.currency,
            "time_zone": str(self.hass.config.time_zone),
            "clock": {"iso": now.isoformat(), "minute": now.hour * 60 + now.minute, "day": tariff.day_type(now.date())},
            "caps": p.caps,
            "battery": {**{k: v for k, v in bat.items() if k != "until"}, "until": bat["until"].isoformat() if bat["until"] else None},
        }

    async def _apply(self, change) -> None:
        """Add, rename or remove a subentry, then reload so its device and entities follow."""
        self.self_reload = True
        change()
        await self.hass.config_entries.async_reload(self.entry.entry_id)

    def rename_entity_ids(self, p: Planner, base: str | None = None) -> None:
        """Give a plan's entities ids that match its name, like renaming a device in Settings offers to.
        Only on request: the Energy dashboard, cards and automations keep using the old ids until re-pointed."""
        reg = er.async_get(self.hass)
        base = slugify(base or p.title) or slugify(p.title)
        for ent in er.async_entries_for_config_entry(reg, self.entry.entry_id):
            if not ent.unique_id.startswith(f"{p.prefix}_") or not ent.original_name:
                continue
            domain = ent.entity_id.split(".")[0]
            want = new = f"{domain}.{base}_{slugify(ent.original_name)}"
            n = 2
            while new != ent.entity_id and reg.async_get(new) is not None:
                new, n = f"{want}_{n}", n + 1
            if new != ent.entity_id:
                reg.async_update_entity(ent.entity_id, new_entity_id=new)

    async def async_save(self, plan_id: str, plan: dict[str, Any], id_prefix: str | None = None) -> str:
        p = self.planners[plan_id]
        clean = tariff.sanitize_plan(plan)
        clean["name"] = unique_name(clean.get("name"), self.names(plan_id))
        sub = self.entry.subentries[plan_id]
        renamed = clean["name"] != sub.title  # the subentry title is the saved name
        p.set_plan(clean)
        await self.persist()
        if renamed:  # the device and entity names follow the plan name
            await self._apply(lambda: self.hass.config_entries.async_update_subentry(self.entry, sub, title=clean["name"]))
        if id_prefix:  # sensor ids you chose (they don't follow renames on their own)
            hub = _hub(self.hass)
            if hub and plan_id in hub.planners:
                hub.rename_entity_ids(hub.planners[plan_id], id_prefix)
        return plan_id

    async def async_create(self, template: str | None, copy_from: str | None, name: str | None, id_prefix: str | None = None) -> str:
        if copy_from and copy_from in self.planners:
            data, default = {CONF_COPY_FROM: copy_from}, f"{self.planners[copy_from].title} copy"
        else:
            template = template if template in tariff.TEMPLATES else "blank"
            data, default = {CONF_TEMPLATE: template}, ("New plan" if template == "blank" else tariff.TEMPLATES[template]()["name"])
        sub = ConfigSubentry(data=MappingProxyType(data), subentry_type=SUBENTRY_PLAN, title=unique_name(name or default, self.names()), unique_id=None)
        await self._apply(lambda: self.hass.config_entries.async_add_subentry(self.entry, sub))
        hub = _hub(self.hass)  # after the reload
        if id_prefix and hub and sub.subentry_id in hub.planners and slugify(id_prefix) != slugify(sub.title):
            hub.rename_entity_ids(hub.planners[sub.subentry_id], id_prefix)  # sensor ids you chose, not ones from the name
        return sub.subentry_id

    async def async_delete(self, plan_id: str) -> None:
        if plan_id not in self.planners:
            raise HomeAssistantError("That plan no longer exists")
        if len(self.planners) == 1:
            raise HomeAssistantError("Keep at least one plan")
        await self._apply(lambda: self.hass.config_entries.async_remove_subentry(self.entry, plan_id))


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Once per start: websocket API and the front-end file. The panel itself belongs to the entry."""
    for cmd in (ws_get, ws_save, ws_plan_create, ws_plan_delete):
        websocket_api.async_register_command(hass, cmd)

    js_dir = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(STATIC_URL, str(js_dir), cache_headers=False)]
    )
    version = (await async_get_integration(hass, DOMAIN)).version
    url = f"{STATIC_URL}/{JS_FILE}?v={version}"
    hass.data.setdefault(DOMAIN, {})[_JS_URL] = url
    frontend.add_extra_js_url(hass, url)
    return True


async def async_migrate_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Version 1 kept one plan in its own file. It becomes the first plan subentry and keeps its entity ids."""
    if entry.version == 1:
        old = await Store(hass, STORAGE_VERSION, STORAGE_KEY).async_load()
        if old is None:
            plan = tariff.TEMPLATES.get(entry.data.get(CONF_TEMPLATE), tariff.blank_plan)()
        else:
            if old.get("version") != tariff.VERSION:
                await Store(hass, 1, f"{STORAGE_KEY}_v1_backup").async_save(old)
            plan = tariff.sanitize_plan(old)
        sub = ConfigSubentry(data=MappingProxyType({CONF_LEGACY: True}), subentry_type=SUBENTRY_PLAN, title=plan["name"], unique_id=None)
        await Store(hass, STORAGE_VERSION, PLANS_KEY).async_save({"plans": {sub.subentry_id: plan}})
        hass.config_entries.async_add_subentry(entry, sub)
        hass.config_entries.async_update_entry(entry, version=2)
        _LOGGER.info("Energy Planner: your plan is now the first of any number of plans")
    return True


async def _async_register_panel(hass: HomeAssistant, show_sidebar: bool) -> None:
    """(Re)register the editor page. Hidden from the sidebar it still opens at /energy-planner."""
    frontend.async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
    await panel_custom.async_register_panel(
        hass,
        webcomponent_name="energy-planner-panel",
        frontend_url_path=PANEL_URL,
        module_url=hass.data[DOMAIN][_JS_URL],
        sidebar_title=PANEL_TITLE if show_sidebar else None,
        sidebar_icon=PANEL_ICON if show_sidebar else None,
        require_admin=True,
    )


def entry_currency(hass: HomeAssistant, entry: ConfigEntry) -> str:
    return entry.options.get(CONF_CURRENCY) or entry.data.get(CONF_CURRENCY) or hass.config.currency


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    store = Store(hass, STORAGE_VERSION, PLANS_KEY)
    data = await store.async_load() or {}
    stored = data.get("plans") if isinstance(data.get("plans"), dict) else {}
    currency = entry_currency(hass, entry)

    planners: dict[str, Planner] = {}
    for sub in entry.get_subentries_of_type(SUBENTRY_PLAN):
        plan = stored.get(sub.subentry_id)
        if plan is None:  # new: a copy of another plan, or a template
            src = sub.data.get(CONF_COPY_FROM)
            plan = copy.deepcopy(stored[src]) if src in stored else tariff.TEMPLATES.get(sub.data.get(CONF_TEMPLATE), tariff.blank_plan)()
        plan = tariff.sanitize_plan(plan)
        plan["name"] = sub.title  # the subentry title is the name (renaming in Settings works too)
        prefix = entry.entry_id if sub.data.get(CONF_LEGACY) else sub.subentry_id
        planners[sub.subentry_id] = Planner(hass, sub.subentry_id, prefix, plan, currency)

    hub = Hub(hass, entry, store, planners)
    if {pid: p.plan for pid, p in planners.items()} != stored:
        await hub.persist()  # new plans written, upgraded layouts saved, deleted plans dropped
    hub.start()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = hub
    await _async_register_panel(hass, entry.options.get(CONF_SIDEBAR, True))
    entry.async_on_unload(entry.add_update_listener(_entry_changed))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def _entry_changed(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """A plan was added, renamed or deleted in Settings, or the options changed: reload so everything follows."""
    hub = hass.data.get(DOMAIN, {}).get(entry.entry_id)
    if isinstance(hub, Hub) and (hub.self_reload or (
        hub.options == dict(entry.options) and hub.signature() == [(s.subentry_id, s.title) for s in entry.get_subentries_of_type(SUBENTRY_PLAN)]
    )):
        return
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if ok:
        hass.data[DOMAIN].pop(entry.entry_id).stop()
        frontend.async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
    return ok


def _hub(hass: HomeAssistant) -> Hub | None:
    return next((v for v in (hass.data.get(DOMAIN) or {}).values() if isinstance(v, Hub)), None)


def _find(hass: HomeAssistant, connection, msg) -> tuple[Hub | None, Planner | None]:
    hub = _hub(hass)
    p = hub.get(msg.get("plan_id"), msg.get("device_id")) if hub else None
    if hub is None:
        connection.send_error(msg["id"], "not_ready", "Energy Planner is not set up")
    elif p is None:
        connection.send_error(msg["id"], "not_found", "That plan doesn't exist any more")
    return hub, p


@websocket_api.websocket_command({vol.Required("type"): "energy_planner/get", vol.Optional("plan_id"): str, vol.Optional("device_id"): str})
@callback
def ws_get(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    hub, p = _find(hass, connection, msg)
    if p:
        p.refresh()
        connection.send_result(msg["id"], hub.payload(p))


async def _run(hass, connection, msg, op) -> None:
    """Run a change, then answer with the plan it left selected (from the reloaded hub when there was a reload)."""
    hub = _hub(hass)
    if hub is None:
        connection.send_error(msg["id"], "not_ready", "Energy Planner is not set up")
        return
    try:
        pid = await op(hub)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "failed", str(err))
        return
    hub = _hub(hass)
    p = hub.get(pid) if hub else None
    if p is None:
        connection.send_error(msg["id"], "not_found", "That plan doesn't exist any more")
        return
    connection.send_result(msg["id"], hub.payload(p))


@websocket_api.websocket_command(
    {vol.Required("type"): "energy_planner/save", vol.Required("plan"): dict, vol.Optional("plan_id"): str, vol.Optional("id_prefix"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_save(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    async def op(hub: Hub):
        p = hub.get(msg.get("plan_id"))
        if p is None:
            raise HomeAssistantError("That plan doesn't exist any more")
        return await hub.async_save(p.plan_id, msg["plan"], msg.get("id_prefix"))
    await _run(hass, connection, msg, op)


@websocket_api.websocket_command(
    {vol.Required("type"): "energy_planner/plan_create", vol.Optional("template"): str, vol.Optional("copy_from"): str, vol.Optional("name"): str, vol.Optional("id_prefix"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_plan_create(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(hass, connection, msg, lambda hub: hub.async_create(msg.get("template"), msg.get("copy_from"), msg.get("name"), msg.get("id_prefix")))


@websocket_api.websocket_command({vol.Required("type"): "energy_planner/plan_delete", vol.Required("plan_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_plan_delete(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    async def op(hub: Hub):
        await hub.async_delete(msg["plan_id"])
        return None  # back to the first plan
    await _run(hass, connection, msg, op)
