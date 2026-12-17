"""Energy Planner: a tariff and battery schedule you edit in a friendly UI."""
from __future__ import annotations

import copy
import logging
import uuid
from datetime import date, datetime
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.loader import async_get_integration
from homeassistant.util import dt as dt_util

from . import tariff
from .const import (
    CONF_CURRENCY,
    CONF_SIDEBAR,
    CONF_TEMPLATE,
    DOMAIN,
    JS_FILE,
    CONF_SITE,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL,
    SIGNAL_UPDATE,
    STATIC_URL,
    PLANS_KEY,
    STORAGE_KEY,
    STORAGE_VERSION,
)

_LOGGER = logging.getLogger(__name__)
PLATFORMS = ["sensor", "binary_sensor", "select"]
_JS_URL = "js_url"  # key in hass.data[DOMAIN]


class Planner:
    """Holds your plans (one is in use) and works out what is happening right now."""

    def __init__(self, hass: HomeAssistant, store: Store, data: dict[str, Any], currency: str, entry_id: str = "", title: str = PANEL_TITLE) -> None:
        self.hass = hass
        self.entry_id = entry_id
        self.title = title
        self._store = store
        # id -> {"plan": {...}, "start_on": "YYYY-MM-DD" | None}, in the order they were made
        self.items: dict[str, dict[str, Any]] = {i["id"]: {"plan": i["plan"], "start_on": i.get("start_on")} for i in data["plans"]}
        self.active: str = data["active"] if data["active"] in self.items else next(iter(self.items))
        self.currency = currency
        self.snap: dict[str, Any] = {}
        self._unsub = None
        # Export top-ups with a kWh cap: the meter reading when each window opened, and the kWh used so far.
        self._cap_base: dict[str, float] = {}
        self.caps: dict[str, dict[str, Any]] = {}
        self.refresh()

    @property
    def signal(self) -> str:
        return f"{SIGNAL_UPDATE}_{self.entry_id}"

    @property
    def plan(self) -> dict[str, Any]:
        return self.items[self.active]["plan"]

    def names(self) -> dict[str, str]:
        return {pid: it["plan"]["name"] for pid, it in self.items.items()}

    def _unique_name(self, name: str, exclude: str | None = None) -> str:
        taken = {n for pid, n in self.names().items() if pid != exclude}
        name = (name or "My plan").strip() or "My plan"
        out, n = name, 2
        while out in taken:
            out, n = f"{name} ({n})", n + 1
        return out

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
        due = self._due(now.date())
        if due:  # a plan you scheduled has reached its start day
            self.hass.async_create_task(self.async_activate(due))
            return
        self.refresh(now)
        async_dispatcher_send(self.hass, self.signal)

    def _due(self, today: date) -> str | None:
        """The scheduled plan whose start day has come (the latest one, if several), if it is not already in use."""
        due = [(it["start_on"], pid) for pid, it in self.items.items() if pid != self.active and it.get("start_on") and it["start_on"] <= today.isoformat()]
        return max(due)[1] if due else None

    async def _persist(self) -> None:
        await self._store.async_save(
            {"active": self.active, "plans": [{"id": pid, "plan": it["plan"], "start_on": it.get("start_on")} for pid, it in self.items.items()]}
        )
        self.refresh()
        async_dispatcher_send(self.hass, self.signal)

    def _get(self, plan_id: str | None) -> str:
        pid = plan_id or self.active
        if pid not in self.items:
            raise HomeAssistantError("That plan no longer exists")
        return pid

    async def async_save(self, plan: dict[str, Any], plan_id: str | None = None) -> None:
        pid = self._get(plan_id)
        clean = tariff.sanitize_plan(plan)
        clean["name"] = self._unique_name(clean.get("name"), pid)
        self.items[pid]["plan"] = clean
        if pid == self.active:
            self._cap_base.clear()
        await self._persist()

    async def async_create(self, template: str | None, copy_from: str | None, name: str | None) -> str:
        if copy_from:
            plan = copy.deepcopy(self.items[self._get(copy_from)]["plan"])
            name = name or f"{plan['name']} copy"
        else:
            plan = tariff.TEMPLATES.get(template or "", tariff.blank_plan)()
            name = name or ("New plan" if not template else plan["name"])
        plan["name"] = self._unique_name(name)
        pid = uuid.uuid4().hex[:8]
        self.items[pid] = {"plan": tariff.sanitize_plan(plan), "start_on": None}
        await self._persist()
        return pid

    async def async_delete(self, plan_id: str) -> None:
        pid = self._get(plan_id)
        if pid == self.active:
            raise HomeAssistantError("Switch to another plan before deleting the one in use")
        del self.items[pid]
        await self._persist()

    async def async_activate(self, plan_id: str) -> None:
        pid = self._get(plan_id)
        self.active = pid
        today = dt_util.now().date().isoformat()
        for it in self.items.values():  # this one, and any other date that has already passed, is settled
            if it.get("start_on") and it["start_on"] <= today:
                it["start_on"] = None
        self.items[pid]["start_on"] = None
        self._cap_base.clear()
        await self._persist()

    async def async_schedule(self, plan_id: str, start_on: str | None) -> None:
        pid = self._get(plan_id)
        if start_on:
            try:
                date.fromisoformat(start_on)
            except ValueError as err:
                raise HomeAssistantError("That date doesn't look right") from err
            if pid == self.active:
                raise HomeAssistantError("This plan is already in use")
        self.items[pid]["start_on"] = start_on or None
        await self._persist()

    def payload(self, plan_id: str | None = None) -> dict[str, Any]:
        """Everything the panel and card need, JSON-safe. `plan` is the one asked for (default: the one in use)."""
        now = self.snap["now"]
        pid = plan_id if plan_id in self.items else self.active
        plan = self.items[pid]["plan"]
        bat = self.snap["battery"] if pid == self.active else tariff.battery_state(plan, now)
        return {
            "entry_id": self.entry_id,
            "sites": [{"id": p.entry_id, "title": p.title} for p in _planners(self.hass)],
            "plan": plan,
            "plan_id": pid,
            "active": self.active,
            "plans": [
                {"id": i, "name": it["plan"]["name"], "start_on": it.get("start_on"), "active": i == self.active}
                for i, it in self.items.items()
            ],
            "currency": self.currency,
            "time_zone": str(self.hass.config.time_zone),
            "clock": {"iso": now.isoformat(), "minute": now.hour * 60 + now.minute, "day": tariff.day_type(now.date())},
            "caps": self.caps if pid == self.active else {},
            "battery": {**{k: v for k, v in bat.items() if k != "until"}, "until": bat["until"].isoformat() if bat["until"] else None},
        }


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Once per start: websocket API and the front-end file. The panel itself belongs to the entry."""
    websocket_api.async_register_command(hass, ws_get)
    websocket_api.async_register_command(hass, ws_save)
    for cmd in (ws_plan_create, ws_plan_delete, ws_plan_activate, ws_plan_schedule):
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


async def _sync_panel(hass: HomeAssistant) -> None:
    """One editor page for every system: in the sidebar if any loaded system wants it, gone when none is loaded."""
    loaded = [e for e in hass.config_entries.async_entries(DOMAIN) if isinstance(hass.data[DOMAIN].get(e.entry_id), Planner)]
    if not loaded:
        frontend.async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
        return
    await _async_register_panel(hass, any(e.options.get(CONF_SIDEBAR, True) for e in loaded))


async def _renamed(hass: HomeAssistant, entry: ConfigEntry) -> None:
    planner = hass.data[DOMAIN].get(entry.entry_id)
    if isinstance(planner, Planner) and planner.title != entry.title:  # new name shows on the device and the editor chips
        await hass.config_entries.async_reload(entry.entry_id)


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Deleting an added system deletes its plans. The first system's files are left alone (they predate systems)."""
    if entry.data.get(CONF_SITE):
        await Store(hass, STORAGE_VERSION, f"{PLANS_KEY}.{entry.entry_id}").async_remove()


def entry_currency(hass: HomeAssistant, entry: ConfigEntry) -> str:
    return entry.options.get(CONF_CURRENCY) or entry.data.get(CONF_CURRENCY) or hass.config.currency


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    # the first system keeps the original files; systems added later get their own
    key = f"{PLANS_KEY}.{entry.entry_id}" if entry.data.get(CONF_SITE) else PLANS_KEY
    store = Store(hass, STORAGE_VERSION, key)
    data = await store.async_load()
    if data is None:
        # first run with plans: carry over the single plan an earlier version saved, or start from the chosen template
        old = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        plan = None if entry.data.get(CONF_SITE) else await old.async_load()
        if plan is None:
            plan = tariff.TEMPLATES.get(entry.data.get(CONF_TEMPLATE), tariff.blank_plan)()
        elif plan.get("version") != tariff.VERSION:
            await Store(hass, 1, f"{STORAGE_KEY}_v1_backup").async_save(plan)
        first_id = uuid.uuid4().hex[:8] if entry.data.get(CONF_SITE) else "main"
        data = {"active": first_id, "plans": [{"id": first_id, "plan": tariff.sanitize_plan(plan), "start_on": None}]}
        await store.async_save(data)
    else:
        clean = [{**i, "plan": tariff.sanitize_plan(i["plan"])} for i in data["plans"]]
        if clean != data["plans"]:
            data = {**data, "plans": clean}
            await store.async_save(data)

    planner = Planner(hass, store, data, entry_currency(hass, entry), entry.entry_id, entry.title)
    due = planner._due(dt_util.now().date())
    if due:  # a start day passed while Home Assistant was off
        await planner.async_activate(due)
    planner.start()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = planner
    await _sync_panel(hass)
    entry.async_on_unload(entry.add_update_listener(_renamed))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if ok:
        hass.data[DOMAIN].pop(entry.entry_id).stop()
        await _sync_panel(hass)
    return ok


def _planners(hass: HomeAssistant) -> list[Planner]:
    return [v for v in (hass.data.get(DOMAIN) or {}).values() if isinstance(v, Planner)]


def _planner(hass: HomeAssistant, msg: dict[str, Any] | None = None) -> Planner | None:
    """The system a message is about: by entry id or device id, else the first one."""
    items = _planners(hass)
    msg = msg or {}
    if msg.get("device_id"):  # an id that matches nothing is an error, never "the first system"
        dev = dr.async_get(hass).async_get(msg["device_id"])
        ids = set(dev.config_entries) if dev else set()
        items = [p for p in items if p.entry_id in ids]
    elif msg.get("entry_id"):
        items = [p for p in items if p.entry_id == msg["entry_id"]]
    return items[0] if items else None


def _ready(hass: HomeAssistant, connection, msg) -> Planner | None:
    planner = _planner(hass, msg)
    if planner is None:
        connection.send_error(msg["id"], "not_found", "That Energy Planner system is not set up (any more)")
    return planner


@websocket_api.websocket_command({vol.Required("type"): "energy_planner/get", vol.Optional("plan_id"): str, vol.Optional("entry_id"): str, vol.Optional("device_id"): str})
@callback
def ws_get(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    planner = _ready(hass, connection, msg)
    if planner:
        planner.refresh()
        connection.send_result(msg["id"], planner.payload(msg.get("plan_id")))


async def _run(hass, connection, msg, op) -> None:
    """Run a plan change, then answer with the plan it left selected."""
    planner = _ready(hass, connection, msg)
    if planner is None:
        return
    try:
        pid = await op(planner)
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "failed", str(err))
        return
    connection.send_result(msg["id"], planner.payload(pid))


@websocket_api.websocket_command(
    {vol.Required("type"): "energy_planner/save", vol.Required("plan"): dict, vol.Optional("plan_id"): str, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_save(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    async def op(p: Planner):
        await p.async_save(msg["plan"], msg.get("plan_id"))
        return msg.get("plan_id")
    await _run(hass, connection, msg, op)


@websocket_api.websocket_command(
    {vol.Required("type"): "energy_planner/plan_create", vol.Optional("template"): str, vol.Optional("copy_from"): str, vol.Optional("name"): str, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_plan_create(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    await _run(hass, connection, msg, lambda p: p.async_create(msg.get("template"), msg.get("copy_from"), msg.get("name")))


@websocket_api.websocket_command({vol.Required("type"): "energy_planner/plan_delete", vol.Required("plan_id"): str, vol.Optional("entry_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_plan_delete(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    async def op(p: Planner):
        await p.async_delete(msg["plan_id"])
        return p.active
    await _run(hass, connection, msg, op)


@websocket_api.websocket_command({vol.Required("type"): "energy_planner/plan_activate", vol.Required("plan_id"): str, vol.Optional("entry_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_plan_activate(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    async def op(p: Planner):
        await p.async_activate(msg["plan_id"])
        return msg["plan_id"]
    await _run(hass, connection, msg, op)


@websocket_api.websocket_command(
    {vol.Required("type"): "energy_planner/plan_schedule", vol.Required("plan_id"): str, vol.Required("start_on"): vol.Any(str, None), vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_plan_schedule(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    async def op(p: Planner):
        await p.async_schedule(msg["plan_id"], msg["start_on"])
        return msg["plan_id"]
    await _run(hass, connection, msg, op)
