"""Shared base entity."""
from __future__ import annotations

from homeassistant.core import callback
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity

from . import Planner
from .const import DOMAIN, SIGNAL_UPDATE


class PlannerEntity(Entity):
    _attr_should_poll = False
    _attr_has_entity_name = True

    def __init__(self, planner: Planner, entry_id: str, key: str, name: str) -> None:
        self.planner = planner
        self._attr_unique_id = f"{entry_id}_{key}"
        self._attr_name = name
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry_id)},
            name="Energy Planner",
            manufacturer="Energy Planner",
            entry_type=None,
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_UPDATE, self._update))

    @callback
    def _update(self) -> None:
        self.async_write_ha_state()
