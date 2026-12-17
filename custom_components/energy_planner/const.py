"""Constants for Energy Planner."""
DOMAIN = "energy_planner"
STORAGE_KEY = "energy_planner.plan"
PLANS_KEY = "energy_planner.plans"
STORAGE_VERSION = 1
SIGNAL_UPDATE = "energy_planner_update"
PANEL_URL = "energy-planner"
PANEL_TITLE = "Energy Planner"
PANEL_ICON = "mdi:lightning-bolt-circle"
STATIC_URL = "/energy_planner_static"
JS_FILE = "energy-planner.js"

CONF_TEMPLATE = "template"
CONF_CURRENCY = "currency"
CONF_SIDEBAR = "show_sidebar"
CONF_NAME = "name"
CONF_COPY_FROM = "copy_from"
CONF_LEGACY = "legacy"  # the plan an older version made: keeps the entity ids it already had
SUBENTRY_PLAN = "plan"

# Shown first in the currency picker. Any other ISO 4217 code can be typed in.
COMMON_CURRENCIES = [
    "AUD", "NZD", "USD", "CAD", "GBP", "EUR", "CHF", "SEK", "NOK", "DKK",
    "SGD", "HKD", "JPY", "INR", "ZAR", "BRL", "MXN", "PLN", "CZK", "HUF", "ILS", "AED",
]
