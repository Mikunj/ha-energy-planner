"""Config flow: pick a starting template. Everything else is edited in the panel."""
from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult
from homeassistant.helpers import selector

from .const import DOMAIN


class EnergyPlannerConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title="Energy Planner", data=user_input)
        schema = vol.Schema(
            {
                vol.Required("template", default="blank"): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=["blank", "globird_zerohero"],
                        translation_key="template",
                        mode=selector.SelectSelectorMode.LIST,
                    )
                )
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)
