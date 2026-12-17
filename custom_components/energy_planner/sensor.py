"""Sensors: buy and sell price, their periods, next change, battery plan, daily supply charge."""
from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import tariff
from .const import DOMAIN
from .entity import PlannerEntity


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    for p in hass.data[DOMAIN][entry.entry_id].planners.values():  # one set per plan, on that plan's device
        e = p.prefix
        async_add_entities(
            [BuyPrice(p, e), SellPrice(p, e), BuyPeriod(p, e), SellPeriod(p, e), NextChange(p, e), BatteryPlan(p, e), SupplyCharge(p, e)],
            config_subentry_id=p.plan_id,
        )


def _iso(d) -> str | None:
    return d.isoformat() if d else None


class _Price(PlannerEntity, SensorEntity):
    _attr_icon = "mdi:cash"
    _attr_suggested_display_precision = 3

    @property
    def native_unit_of_measurement(self) -> str:
        return f"{self.planner.currency}/kWh"

    def _lane(self, key: str) -> dict[str, Any]:
        return self.planner.snap["price"][key]


class BuyPrice(_Price):
    """What you pay per kWh right now (the bill calls it usage / import)."""

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "import_price", "buy_price")

    @property
    def native_value(self) -> float:
        return round(self._lane("buy")["price"], 5)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        s = self._lane("buy")
        n = s["next"] or {}
        return {
            "period": s["label"], "category": s["category"], "since": _iso(s["since"]), "until": _iso(s["until"]),
            "next_period": n.get("label"), "next_price": n.get("price"),
        }


class SellPrice(_Price):
    """What you earn per kWh exported right now, including an export top-up while it applies."""

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "export_price", "sell_price")

    @property
    def native_value(self) -> float:
        return round(self._lane("sell")["total"], 5)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        s = self._lane("sell")
        n = s["next"] or {}
        return {
            "period": s["label"], "feed_in_price": s["price"], "top_up": [b["label"] for b in s["bonus"]],
            "top_up_price": round(sum(b["price"] for b in s["bonus"]), 5), "until": _iso(s["until"]),
            "next_period": n.get("label"), "next_price": n.get("price"),
        }


class _Period(PlannerEntity, SensorEntity):
    lane = "buy"

    @property
    def native_value(self) -> str:
        return self.planner.snap["price"][self.lane]["label"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        s = self.planner.snap["price"][self.lane]
        n = s["next"] or {}
        return {
            "plan": self.planner.plan["name"], "category": s["category"],
            "since": _iso(s["since"]), "until": _iso(s["until"]),
            "next_period": n.get("label"), "next_price": n.get("price"),
            "today": tariff.day_schedule(self.planner.plan, self.planner.snap["now"].date())[self.lane],
        }


class BuyPeriod(_Period):
    _attr_icon = "mdi:clock-time-four-outline"
    lane = "buy"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "current_period", "buy_period")


class SellPeriod(_Period):
    _attr_icon = "mdi:solar-power"
    lane = "sell"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "sell_period", "sell_period")


class NextChange(PlannerEntity, SensorEntity):
    """When the buy or sell price next changes, whichever comes first."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_icon = "mdi:update"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "next_change", "next_price_change")

    @property
    def native_value(self):
        ends = [s["until"] for s in self.planner.snap["price"].values() if s["until"]]
        return min(ends) if ends else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        out = {}
        for lane, s in self.planner.snap["price"].items():
            n = s["next"] or {}
            out[f"next_{lane}_period"], out[f"next_{lane}_price"], out[f"{lane}_changes_at"] = n.get("label"), n.get("price"), _iso(s["until"])
        return out


class BatteryPlan(PlannerEntity, SensorEntity):
    """What the plan wants the battery to do right now. It only reports; automations act on it."""

    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = ["charge", "use", "export", "hold"]
    _attr_icon = "mdi:battery-clock"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "battery_action", "battery_plan")

    @property
    def native_value(self) -> str:
        return self.planner.snap["battery"]["action"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        b = self.planner.snap["battery"]
        return {
            "charge_to_percent": b["target"], "charge_style": b["style"], "max_power_kw": b["max_kw"],
            "stop_export_at_percent": b["stop_at"], "reserve_percent": b["reserve"], "until": _iso(b["until"]),
            "battery_connected": self.planner.plan["bat"]["connected"], "follows_prices": self.planner.plan["bat"]["auto"],
        }


class SupplyCharge(PlannerEntity, SensorEntity):
    _attr_icon = "mdi:transmission-tower"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "daily_supply_charge", "daily_supply_charge")

    @property
    def native_value(self) -> float:
        return tariff.supply_amount(self.planner.plan)

    @property
    def native_unit_of_measurement(self) -> str:
        return f"{self.planner.currency}/day"
