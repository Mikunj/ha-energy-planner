"""Energy Planner: a tariff and battery schedule you edit in a friendly UI."""
from __future__ import annotations

import logging
from datetime import datetime
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import tariff
from .const import (
    DOMAIN,
    JS_FILE,
    PANEL_URL,
    SIGNAL_UPDATE,
    STATIC_URL,
    STORAGE_KEY,
    STORAGE_VERSION,
)

_LOGGER = logging.getLogger(__name__)
PLATFORMS = ["sensor", "binary_sensor"]
_VERSION = "0.1.0"


class Planner:
    """Holds the plan and works out what is happening right now."""

    def __init__(self, hass: HomeAssistant, store: Store, plan: dict[str, Any]) -> None:
        self.hass = hass
        self._store = store
        self.plan = plan
        self.snap: dict[str, Any] = {}
        self._unsub = None
        self.refresh()

    def refresh(self, now: datetime | None = None) -> None:
        now = now or dt_util.now()
        self.snap = {
            "now": now,
            "price": tariff.price_state(self.plan, now),
            "battery": tariff.battery_state(self.plan, now),
            "credit": tariff.credit_active(self.plan, now),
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
        self.refresh(dt_util.as_local(now))
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    async def async_save(self, plan: dict[str, Any]) -> None:
        self.plan = tariff.sanitize_plan(plan)
        await self._store.async_save(self.plan)
        self.refresh()
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    def payload(self) -> dict[str, Any]:
        """Everything the panel and card need, JSON-safe."""
        price, bat = self.snap["price"], self.snap["battery"]
        iso = lambda d: d.isoformat() if d else None  # noqa: E731
        return {
            "plan": self.plan,
            "currency": self.hass.config.currency,
            "suggested": tariff.suggest_windows(self.plan),
            "now": {
                "price": {
                    **{k: price[k] for k in ("label", "imp", "exp", "standard", "category")},
                    "since": iso(price["since"]),
                    "until": iso(price["until"]),
                    "next": {**price["next"], "at": iso(price["next"]["at"])},
                },
                "battery": {**bat, "until": iso(bat["until"])},
                "credit": self.snap["credit"],
            },
        }


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Register the websocket API, the front-end file and the sidebar panel once."""
    websocket_api.async_register_command(hass, ws_get)
    websocket_api.async_register_command(hass, ws_save)

    js_dir = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(STATIC_URL, str(js_dir), cache_headers=False)]
    )
    url = f"{STATIC_URL}/{JS_FILE}?v={_VERSION}"
    frontend.add_extra_js_url(hass, url)
    await panel_custom.async_register_panel(
        hass,
        webcomponent_name="energy-planner-panel",
        frontend_url_path=PANEL_URL,
        module_url=url,
        sidebar_title="Energy Planner",
        sidebar_icon="mdi:lightning-bolt-circle",
        require_admin=True,
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
    plan = await store.async_load()
    if plan is None:
        make = tariff.TEMPLATES.get(entry.data.get("template"), tariff.blank_plan)
        plan = make()
        await store.async_save(plan)
    else:
        plan = tariff.sanitize_plan(plan)

    planner = Planner(hass, store, plan)
    planner.start()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = planner
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if ok:
        hass.data[DOMAIN].pop(entry.entry_id).stop()
    return ok


def _planner(hass: HomeAssistant) -> Planner | None:
    items = hass.data.get(DOMAIN) or {}
    return next(iter(items.values()), None)


@websocket_api.websocket_command({vol.Required("type"): "energy_planner/get"})
@callback
def ws_get(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    planner = _planner(hass)
    if planner is None:
        connection.send_error(msg["id"], "not_ready", "Energy Planner is not set up")
        return
    planner.refresh()
    connection.send_result(msg["id"], planner.payload())


@websocket_api.websocket_command(
    {vol.Required("type"): "energy_planner/save", vol.Required("plan"): dict}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_save(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    planner = _planner(hass)
    if planner is None:
        connection.send_error(msg["id"], "not_ready", "Energy Planner is not set up")
        return
    await planner.async_save(msg["plan"])
    connection.send_result(msg["id"], planner.payload())
