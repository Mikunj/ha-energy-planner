"""Config flow: pick a starting plan and currency. Everything else is edited in the panel."""
from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    ConfigSubentryFlow,
    OptionsFlow,
    SubentryFlowResult,
)
from homeassistant.core import callback
from homeassistant.helpers import selector

from . import tariff, unique_name
from .const import (
    COMMON_CURRENCIES,
    CONF_CURRENCY,
    CONF_NAME,
    CONF_SIDEBAR,
    CONF_TEMPLATE,
    DOMAIN,
    SUBENTRY_PLAN,
)


def _template_selector() -> selector.SelectSelector:
    return selector.SelectSelector(
        selector.SelectSelectorConfig(options=["blank", "globird_zerohero"], translation_key="template", mode=selector.SelectSelectorMode.LIST)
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
    """One Energy Planner per Home Assistant. Plans are subentries: add as many as you like."""

    VERSION = 2

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> "EnergyPlannerOptionsFlow":
        return EnergyPlannerOptionsFlow()

    @classmethod
    @callback
    def async_get_supported_subentry_types(cls, config_entry: ConfigEntry) -> dict[str, type[ConfigSubentryFlow]]:
        return {SUBENTRY_PLAN: PlanSubentryFlow}

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            template = user_input[CONF_TEMPLATE]
            title = "My plan" if template == "blank" else tariff.TEMPLATES[template]()["name"]
            return self.async_create_entry(
                title="Energy Planner",
                data={CONF_CURRENCY: _clean_currency(user_input[CONF_CURRENCY])},
                subentries=[{"subentry_type": SUBENTRY_PLAN, "title": title, "data": {CONF_TEMPLATE: template}, "unique_id": None}],
            )
        schema = vol.Schema(
            {
                vol.Required(CONF_TEMPLATE, default="blank"): _template_selector(),
                vol.Required(CONF_CURRENCY, default=self.hass.config.currency): _currency_selector(),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)


class PlanSubentryFlow(ConfigSubentryFlow):
    """Add a plan from Settings (the editor can add them too), or rename one."""

    def _taken(self, exclude: str | None = None) -> set[str]:
        return {s.title for s in self._get_entry().subentries.values() if s.subentry_id != exclude}

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        if user_input is not None:
            return self.async_create_entry(
                title=unique_name(user_input[CONF_NAME], self._taken()), data={CONF_TEMPLATE: user_input[CONF_TEMPLATE]}
            )
        schema = vol.Schema(
            {
                vol.Required(CONF_NAME, default=unique_name("New plan", self._taken())): str,
                vol.Required(CONF_TEMPLATE, default="blank"): _template_selector(),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        sub = self._get_reconfigure_subentry()
        if user_input is not None:
            return self.async_update_and_abort(self._get_entry(), sub, title=unique_name(user_input[CONF_NAME], self._taken(sub.subentry_id)))
        schema = vol.Schema({vol.Required(CONF_NAME, default=sub.title): str})
        return self.async_show_form(step_id="reconfigure", data_schema=schema)


class EnergyPlannerOptionsFlow(OptionsFlow):
    """Settings: sidebar entry and currency. The integration reloads when they change."""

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
