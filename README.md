# Energy Planner

A Home Assistant integration for your electricity plan: set your prices, extras and battery schedule in a friendly editor, and get sensors you can use anywhere (cards, automations, the Energy dashboard).

> **Status: early (v0.1.0).** The tariff engine is unit-tested. The Home Assistant integration and the UI have been tried only against a stand-in, not yet a real HA install. Expect rough edges and please open issues.

## What you get

**A sidebar editor ("Energy Planner")**
- Your day, top to bottom: tap any block to change its time and prices. Gaps fall back to your standard rate, and overlaps fix themselves.
- Prices in c/kWh (`30.8`, `30.8c` and `$0.308` all work), times in 30-minute steps.
- Extras: a daily credit for using little grid power (like GloBird ZeroHero) and a daily supply charge.
- Optional different prices on weekends.
- Battery tab: "Follow my prices" (charge when cheapest, use the battery when dearest) or your own windows, a single blackout reserve, and a charge style per window: full power, solar first, or gentle.

**A dashboard card** (`custom:energy-planner-card`): current price, how long it lasts, today's strip, what's next, the credit window and what the battery should be doing. Options: `show_strip`, `show_battery`.

**Entities**
| Entity | What it is |
|---|---|
| `sensor.energy_planner_import_price` | Import price right now (currency/kWh) |
| `sensor.energy_planner_export_price` | Export price right now |
| `sensor.energy_planner_current_period` | Period name, with today's schedule and next change as attributes |
| `sensor.energy_planner_next_price_change` | Timestamp of the next change |
| `sensor.energy_planner_battery_should_be` | `charging`, `discharging` or `holding`, with target, reserve, style and end time |
| `sensor.energy_planner_daily_supply_charge` | Your daily supply charge |
| `binary_sensor.energy_planner_free_power` | On while import is free |
| `binary_sensor.energy_planner_credit_window` | On during your credit window |

The import and export price sensors can be used as the "entity with current price" in the Energy dashboard.

The battery sensor only says what the battery *should* do. Controlling an inverter is a separate automation (or a future release) that reads it.

## Install

1. In HACS or the Marketplace, add `https://github.com/Mikunj/ha-energy-planner` as a custom repository (type: Integration) and download it.
2. Restart Home Assistant.
3. Settings → Devices & services → Add integration → **Energy Planner**. Pick a starting plan.
4. Open **Energy Planner** in the sidebar to edit your plan.
5. Add the card from the dashboard card picker (**Energy Planner**).

## Development

```bash
python3 -I tests/test_tariff.py     # engine tests, no Home Assistant needed
python3 build.py                    # src/planner.js + src/panel.css -> frontend/energy-planner.js
python3 -m http.server 8765         # then open /dev/harness.html for the UI with a fake hass
```

The pricing logic lives in `custom_components/energy_planner/tariff.py` and has no Home Assistant imports.
