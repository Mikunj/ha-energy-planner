"""Binary sensors for automations: free power and the credit window."""
from __future__ import annotations

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .entity import PlannerEntity


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    p = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([FreePower(p, entry.entry_id), CreditWindow(p, entry.entry_id)])


class FreePower(PlannerEntity, BinarySensorEntity):
    _attr_icon = "mdi:flash-circle"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "free_power", "Free power")

    @property
    def is_on(self) -> bool:
        return self.planner.snap["price"]["imp"] <= 0.0005


class CreditWindow(PlannerEntity, BinarySensorEntity):
    _attr_icon = "mdi:star-circle"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "credit_window", "Credit window")

    @property
    def is_on(self) -> bool:
        return self.planner.snap["credit"]

    @property
    def extra_state_attributes(self):
        b = self.planner.plan["bonus"]
        return {"name": b["name"], "amount": b["amount"], "max_kwh_per_hour": b["limit"], "enabled": b["on"]}
