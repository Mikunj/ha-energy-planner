"""Binary sensors for automations: free power, the credit window and the export top-up."""
from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import tariff
from .const import DOMAIN
from .entity import PlannerEntity


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    for p in hass.data[DOMAIN][entry.entry_id].planners.values():  # one set per plan, on that plan's device
        async_add_entities([FreePower(p, p.prefix), CreditWindow(p, p.prefix), ExportTopUp(p, p.prefix)], config_subentry_id=p.plan_id)


class FreePower(PlannerEntity, BinarySensorEntity):
    _attr_icon = "mdi:flash-circle"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "free_power", "free_power")

    @property
    def is_on(self) -> bool:
        return self.planner.snap["price"]["buy"]["price"] <= tariff.FREE


class CreditWindow(PlannerEntity, BinarySensorEntity):
    _attr_icon = "mdi:star-circle"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "credit_window", "credit_window")

    @property
    def is_on(self) -> bool:
        return self.planner.snap["credit"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {
            "credits": [
                {"name": x["label"], "amount": x["amount"], "max_kwh_per_hour": x["limit_kwh_h"]}
                for x in self.planner.plan["extras"] if x["type"] == "daily_credit"
            ]
        }


class ExportTopUp(PlannerEntity, BinarySensorEntity):
    """On while an export top-up window is open and still paying (its kWh cap not used up)."""

    _attr_icon = "mdi:transmission-tower-export"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "export_top_up", "export_top_up")

    @property
    def is_on(self) -> bool:
        return bool(self.planner.snap["price"]["sell"]["bonus"])

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        paying = self.planner.snap["price"]["sell"]["bonus"]
        caps = [self.planner.caps.get(b["id"], {}) for b in paying]
        return {
            "name": ", ".join(b["label"] for b in paying) or None,
            "extra_price": round(sum(b["price"] for b in paying), 5),
            "window_open": self.planner.snap["bonus_open"],
            "kwh_left": next((c["remaining"] for c in caps if c.get("remaining") is not None), None),
        }
