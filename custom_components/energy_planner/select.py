"""Select: which plan is in use. Switch it from a dashboard or an automation."""
from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .entity import PlannerEntity


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    async_add_entities([ActivePlan(hass.data[DOMAIN][entry.entry_id], entry.entry_id)])


class ActivePlan(PlannerEntity, SelectEntity):
    """The plan that prices, periods and the battery plan follow. Options are the plan names."""

    _attr_icon = "mdi:swap-horizontal"

    def __init__(self, planner, entry_id):
        super().__init__(planner, entry_id, "active_plan", "active_plan")

    @property
    def options(self) -> list[str]:
        return list(self.planner.names().values())

    @property
    def current_option(self) -> str:
        return self.planner.plan["name"]

    @property
    def extra_state_attributes(self) -> dict:
        return {"scheduled": [{"plan": it["plan"]["name"], "start_on": it["start_on"]} for it in self.planner.items.values() if it.get("start_on")]}

    async def async_select_option(self, option: str) -> None:
        pid = next((i for i, n in self.planner.names().items() if n == option), None)
        if pid is None:
            raise HomeAssistantError(f"No plan called {option}")
        await self.planner.async_activate(pid)
