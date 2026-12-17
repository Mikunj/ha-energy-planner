"""Shared base entity."""
from __future__ import annotations

from homeassistant.core import callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity

from . import Planner
from .const import DOMAIN, PANEL_URL


class PlannerEntity(Entity):
    """Base class. `key` is the stable unique-id suffix, the name comes from translations."""

    _attr_should_poll = False
    _attr_has_entity_name = True

    def __init__(self, planner: Planner, prefix: str, key: str, translation_key: str) -> None:
        self.planner = planner
        self._attr_unique_id = f"{prefix}_{key}"
        self._attr_translation_key = translation_key
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, prefix)},
            name=planner.title,
            manufacturer="Energy Planner",
            model="Tariff and battery plan",
            entry_type=DeviceEntryType.SERVICE,
            # "Visit" button on the device page: opens the editor even when the sidebar entry is hidden
            configuration_url=f"homeassistant://{PANEL_URL}?plan={planner.plan_id}",
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(async_dispatcher_connect(self.hass, self.planner.signal, self._update))

    @callback
    def _update(self) -> None:
        self.async_write_ha_state()
