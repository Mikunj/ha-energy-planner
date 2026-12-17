"""Config flow: pick a starting plan and currency. Everything else is edited in the panel."""
from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    COMMON_CURRENCIES,
    CONF_CURRENCY,
    CONF_NAME,
    CONF_SIDEBAR,
    CONF_SITE,
    CONF_TEMPLATE,
    DOMAIN,
)


def _currency_selector() -> selector.SelectSelector:
    return selector.SelectSelector(
        selector.SelectSelectorConfig(
            options=COMMON_CURRENCIES,
            custom_value=True,
            mode=selector.SelectSelectorMode.DROPDOWN,
        )
    )


def _clean_currency(value: str) -> str:
    return (value or "").strip().upper()[:3]


class EnergyPlannerConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> "EnergyPlannerOptionsFlow":
        return EnergyPlannerOptionsFlow()

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        # One Energy Planner per system (house, site, inverter): add the integration again for the next one.
        taken = {e.title for e in self._async_current_entries()}
        if user_input is not None:
            name = (user_input.get(CONF_NAME) or "").strip() or "Energy Planner"
            base, n = name, len(taken) + 1
            while name in taken:
                name, n = f"{base} {n}", n + 1
            data = {**user_input, CONF_NAME: name, CONF_CURRENCY: _clean_currency(user_input[CONF_CURRENCY]), CONF_SITE: True}
            return self.async_create_entry(title=name, data=data)
        schema = vol.Schema(
            {
                vol.Required(CONF_NAME, default="Energy Planner" if not taken else f"Energy Planner {len(taken) + 1}"): str,
                vol.Required(CONF_TEMPLATE, default="blank"): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=["blank", "globird_zerohero"],
                        translation_key="template",
                        mode=selector.SelectSelectorMode.LIST,
                    )
                ),
                vol.Required(CONF_CURRENCY, default=self.hass.config.currency): _currency_selector(),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)


class EnergyPlannerOptionsFlow(OptionsFlowWithReload):
    """Settings: sidebar entry and currency. Reloads the integration when saved."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(
                data={**user_input, CONF_CURRENCY: _clean_currency(user_input[CONF_CURRENCY])}
            )
        entry = self.config_entry
        currency = entry.options.get(CONF_CURRENCY) or entry.data.get(CONF_CURRENCY) or self.hass.config.currency
        sidebar = entry.options.get(CONF_SIDEBAR, True)
        schema = vol.Schema(
            {
                vol.Required(CONF_SIDEBAR, default=sidebar): selector.BooleanSelector(),
                vol.Required(CONF_CURRENCY, default=currency): _currency_selector(),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
