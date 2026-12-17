"""Sensors: current prices, period, next change, battery action, daily supply charge."""
from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import tariff
from .const import DOMAIN
from .entity import PlannerEntity


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    p = hass.data[DOMAIN][entry.entry_id]
    e = entry.entry_id
    async_add_entities(
        [
            ImportPrice(p, e),
            ExportPrice(p, e),
            CurrentPeriod(p, e),
            NextChange(p, e),
            BatteryAction(p, e),
            SupplyCharge(p, e),
        ]
    )


class _Price(PlannerEntity, SensorEntity):
    _attr_icon = "mdi:cash"
    _attr_suggested_display_precision = 3

    @property
    def native_unit_of_measurement(self) -> str:
        return f"{self.hass.config.currency}/kWh"


class ImportPrice(_Price):
    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "import_price", "Import price")

    @property
    def native_value(self) -> float:
        return round(self.planner.snap["price"]["imp"], 5)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"category": self.planner.snap["price"]["category"]}


class ExportPrice(_Price):
    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "export_price", "Export price")

    @property
    def native_value(self) -> float:
        return round(self.planner.snap["price"]["exp"], 5)


class CurrentPeriod(PlannerEntity, SensorEntity):
    _attr_icon = "mdi:clock-time-four-outline"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "current_period", "Current period")

    @property
    def native_value(self) -> str:
        return self.planner.snap["price"]["label"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        p = self.planner.snap["price"]
        now = self.planner.snap["now"]
        return {
            "plan": self.planner.plan["name"],
            "category": p["category"],
            "until": p["until"].isoformat(),
            "next_period": p["next"]["label"],
            "next_import_price": p["next"]["imp"],
            "next_export_price": p["next"]["exp"],
            "credit_window_active": self.planner.snap["credit"],
            "today": [
                {k: b[k] for k in ("start", "end", "label", "imp", "exp")}
                for b in tariff.day_schedule(self.planner.plan, now.date())
            ],
        }


class NextChange(PlannerEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_icon = "mdi:update"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "next_change", "Next price change")

    @property
    def native_value(self):
        return self.planner.snap["price"]["until"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        n = self.planner.snap["price"]["next"]
        return {"next_period": n["label"], "next_import_price": n["imp"], "next_export_price": n["exp"]}


class BatteryAction(PlannerEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = ["charging", "discharging", "holding"]
    _attr_icon = "mdi:battery-clock"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "battery_action", "Battery should be")

    @property
    def native_value(self) -> str:
        return self.planner.snap["battery"]["action"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        b = self.planner.snap["battery"]
        return {
            "target_soc": b["target"],
            "reserve_soc": b["reserve"],
            "charge_style": b["style"],
            "max_charge_kw": b["max_kw"],
            "until": b["until"].isoformat() if b["until"] else None,
            "battery_connected": self.planner.plan["bat"]["connected"],
            "follows_prices": self.planner.plan["bat"]["auto"],
        }


class SupplyCharge(PlannerEntity, SensorEntity):
    _attr_icon = "mdi:transmission-tower"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "daily_supply_charge", "Daily supply charge")

    @property
    def native_value(self) -> float:
        s = self.planner.plan["supply"]
        return round(s["amount"], 4) if s["on"] else 0.0

    @property
    def native_unit_of_measurement(self) -> str:
        return f"{self.hass.config.currency}/day"
