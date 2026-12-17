# Energy Planner

A Home Assistant integration for your electricity plan: set your prices, extras and battery schedule in a friendly editor, and get sensors you can use anywhere (cards, automations, the Energy dashboard).

> **Status: early (v0.3.0).** The plan engine is unit-tested and the integration has been run on Home Assistant 2026.12. Expect rough edges and please open issues.

## What you get

**An editor ("Energy Planner")** in the sidebar, or open it from the integration's device page (the sidebar entry can be hidden in the integration's settings)
- Built around how a bill reads. **Buying** and **Selling** each have one "all other times" price plus named prices (Peak, Off-peak, Evening feed-in...) that you define once and give any number of time ranges, optionally weekdays or weekends only. Later prices win where they overlap.
- **Extras**: an export top-up (extra c/kWh in a time window, optionally only for the first N kWh after the window opens, counted from an energy sensor you choose), a daily credit for using little grid power (like GloBird ZeroHero) and a daily supply charge.
- **Your day** shows both lanes on one scrollable timeline with a Now marker; **Right now** shows only what applies at this moment.
- Prices in c/kWh (`30.8`, `30.8c` and `$0.308` all work).
- **Battery tab**: "Follow my prices" (charge when buying is cheapest, use the battery when dearest, optionally also export during your top-up window) or your own charge, use and export windows, with a blackout reserve and a charge style per window.
- **Any number of plans, all live at once**: each plan is its own device with its own sensors, so two houses, two inverters or the place you're moving to each have their own buy and sell price. Point the Energy dashboard, a card or an automation at the plan you want; nothing needs "activating". Add, copy, rename and delete plans from the editor (tap the plan name) or from Settings > Devices & services > Energy Planner > Add plan.
- Plans saved by older versions are converted automatically (a copy of the old plan is kept in `.storage`).

**A dashboard card** (`custom:energy-planner-card`): Right now, your day, and what the battery should be doing. Options: `device` (which plan; empty means the first), `show_strip`, `show_battery`.

**Entities** (one set per plan; the ids start with the plan's name, e.g. `sensor.globird_zerohero_buy_price`. The first plan keeps the `energy_planner_` ids an older version gave it)
| Entity | What it is |
|---|---|
| `sensor.energy_planner_buy_price` | What you pay per kWh right now (currency/kWh) |
| `sensor.energy_planner_sell_price` | What you earn per kWh exported right now, including an active export top-up |
| `sensor.energy_planner_buy_period` / `_sell_period` | Name of the current price, with today's schedule and the next change as attributes |
| `sensor.energy_planner_next_price_change` | Timestamp of the next buy or sell change |
| `sensor.energy_planner_battery_plan` | `charge`, `use`, `export` or `hold`, with target, reserve, style, power limit and end time |
| `sensor.energy_planner_daily_supply_charge` | Your daily supply charge |
| `binary_sensor.energy_planner_free_power` | On while buying power is free |
| `binary_sensor.energy_planner_credit_window` | On during your credit window |
| `binary_sensor.energy_planner_export_top_up` | On while an export top-up window is open and still paying (kWh left as an attribute) |

The buy and sell price sensors can be used as the "entity with current price" in the Energy dashboard.

The battery plan sensor only says what the battery *should* do. Controlling an inverter is a separate automation (or a future release) that reads it.

## Install

1. In HACS or the Marketplace, add `https://github.com/Mikunj/ha-energy-planner` as a custom repository (type: Integration) and download it.
2. Restart Home Assistant.
3. Settings → Devices & services → Add integration → **Energy Planner**. Pick a starting plan.
4. Open **Energy Planner** in the sidebar (or the device page's **Visit** button) to edit your plan.
5. Add the card from the dashboard card picker (**Energy Planner**).

**Settings** (Settings → Devices & services → Energy Planner → Configure): show or hide the sidebar entry, and pick your currency (prices show as c, or p for GBP).

## Development

```bash
python3 -I tests/test_tariff.py     # engine tests, no Home Assistant needed
python3 build.py                    # src/editor.js + src/planner.js + src/editor.css -> frontend/energy-planner.js
python3 -m http.server 8765         # then open /dev/harness.html for the UI with a fake hass (?at=19:00&day=we&dark=1&cur=GBP&blank=1)
```

The pricing logic lives in `custom_components/energy_planner/tariff.py` and has no Home Assistant imports.
