import importlib.util
import pathlib
import unittest
from datetime import datetime, timedelta, timezone

spec = importlib.util.spec_from_file_location(
    "tariff", pathlib.Path(__file__).parent.parent / "custom_components/energy_planner/tariff.py"
)
t = importlib.util.module_from_spec(spec)
spec.loader.exec_module(t)

TZ = timezone(timedelta(hours=11))
THU = (2026, 12, 17)  # a weekday
FRI = (2026, 12, 18)
SAT = (2026, 12, 19)  # a weekend day


def at(date, h, mi=0):
    return datetime(*date, h, mi, tzinfo=TZ)


OLD_V1 = {  # the 8-row plan the first version produced for GloBird ZeroHero
    "name": "GloBird ZeroHero", "imp": 0.319, "exp": 0, "split": False,
    "days": {"weekend": None, "week": [
        {"id": "a", "label": "Shoulder", "start": 1380, "end": 600, "imp": 0.319, "exp": 0},
        {"id": "b", "label": "Shoulder", "start": 600, "end": 660, "imp": 0.319, "exp": 0},
        {"id": "c", "label": "Off-peak", "start": 660, "end": 840, "imp": 0, "exp": 0},
        {"id": "d", "label": "Shoulder", "start": 840, "end": 960, "imp": 0.319, "exp": 0},
        {"id": "e", "label": "Peak", "start": 960, "end": 1080, "imp": 0.506, "exp": 0.02},
        {"id": "f", "label": "Peak + Super Export", "start": 1080, "end": 1200, "imp": 0.506, "exp": 0.10},
        {"id": "g", "label": "Peak", "start": 1200, "end": 1260, "imp": 0.506, "exp": 0.02},
        {"id": "h", "label": "Peak", "start": 1260, "end": 1380, "imp": 0.506, "exp": 0},
    ]},
    "bonus": {"on": True, "name": "ZeroHero credit", "amount": 1, "start": 1080, "end": 1200, "limit": 0.03},
    "supply": {"on": True, "amount": 1.485},
    "bat": {"connected": False, "auto": True, "reserve": 20, "windows": []},
}


class LaneTests(unittest.TestCase):
    def setUp(self):
        self.plan = t.globird_zerohero()

    def test_buy_and_sell_are_independent(self):
        s = t.price_state(self.plan, at(THU, 17))
        self.assertEqual((s["buy"]["label"], s["buy"]["price"]), ("Peak", 0.506))
        self.assertEqual((s["sell"]["label"], s["sell"]["price"]), ("Evening feed-in", 0.02))
        # at 5pm buying changes at 11pm but selling changes at 9pm
        self.assertEqual(s["buy"]["until"], at(THU, 23))
        self.assertEqual(s["sell"]["until"], at(THU, 21))

    def test_free_window(self):
        s = t.price_state(self.plan, at(THU, 12))["buy"]
        self.assertEqual((s["label"], s["price"], s["category"]), ("Off-peak", 0.0, "free"))
        self.assertEqual(s["until"], at(THU, 14))
        self.assertEqual(s["next"]["label"], "Shoulder")
        self.assertEqual(s["since"], at(THU, 11))

    def test_base_fills_gaps_and_wraps_midnight(self):
        for hh in (0, 5, 10, 14, 15, 23):
            self.assertTrue(t.price_state(self.plan, at(THU, hh))["buy"]["standard"], hh)
        s = t.price_state(self.plan, at(THU, 23, 30))["buy"]
        self.assertEqual(s["until"], at(FRI, 11))  # base runs 11pm to 11am across midnight
        self.assertEqual(s["since"], at(THU, 23))

    def test_later_times_win_overlap(self):
        plan = t.blank_plan()
        plan["buy"]["rates"] = [
            {"id": "a", "label": "A", "price": 0.1, "times": [{"start": 600, "end": 900, "days": "all"}]},
            {"id": "b", "label": "B", "price": 0.2, "times": [{"start": 780, "end": 960, "days": "all"}]},
        ]
        self.assertEqual(t.price_state(plan, at(THU, 12))["buy"]["label"], "A")
        self.assertEqual(t.price_state(plan, at(THU, 14))["buy"]["label"], "B")

    def test_weekend_only_times(self):
        plan = t.blank_plan()
        plan["buy"]["rates"] = [
            {"id": "w", "label": "Weekend low", "price": 0.1, "times": [{"start": 0, "end": 1440, "days": "weekends"}]}
        ]
        self.assertEqual(t.price_state(plan, at(THU, 12))["buy"]["label"], "Standard")
        self.assertEqual(t.price_state(plan, at(SAT, 12))["buy"]["label"], "Weekend low")

    def test_flat_lane_has_no_next_change(self):
        s = t.price_state(t.blank_plan(), at(THU, 12))["buy"]
        self.assertIsNone(s["until"])
        self.assertIsNone(s["next"])

    def test_day_schedule(self):
        buy = t.day_schedule(self.plan, datetime(*THU).date())["buy"]
        self.assertEqual([(b["start"], b["end"]) for b in buy],
                         [(0, 660), (660, 840), (840, 960), (960, 1380), (1380, 1440)])


class ExtrasTests(unittest.TestCase):
    def setUp(self):
        self.plan = t.globird_zerohero()

    def test_export_bonus_adds_to_sell_price(self):
        s = t.price_state(self.plan, at(THU, 19))["sell"]
        self.assertEqual(s["price"], 0.02)
        self.assertEqual(s["total"], 0.10)
        self.assertEqual(s["bonus"][0]["label"], "Super Export top-up")
        self.assertEqual(t.price_state(self.plan, at(THU, 20, 30))["sell"]["total"], 0.02)

    def test_bonus_stops_when_cap_used_up(self):
        s = t.price_state(self.plan, at(THU, 19), bonus_allowed=set())["sell"]
        self.assertEqual(s["total"], 0.02)
        self.assertEqual(s["bonus"], [])

    def test_credit_window_and_supply(self):
        self.assertTrue(t.credit_active(self.plan, at(THU, 18, 30)))
        self.assertFalse(t.credit_active(self.plan, at(THU, 17, 59)))
        self.assertFalse(t.credit_active(self.plan, at(THU, 20)))
        self.assertEqual(t.supply_amount(self.plan), 1.485)
        self.assertEqual(t.supply_amount(t.blank_plan()), 0)


class MigrationTests(unittest.TestCase):
    def test_old_eight_rows_become_layers(self):
        p = t.sanitize_plan(OLD_V1)
        self.assertEqual(p["version"], 2)
        self.assertEqual(p["buy"]["base"]["price"], 0.319)
        names = sorted((r["label"], r["price"]) for r in p["buy"]["rates"])
        self.assertEqual(names, [("Off-peak", 0.0), ("Peak", 0.506)])  # Peak is one price again
        peak = next(r for r in p["buy"]["rates"] if r["label"] == "Peak")
        self.assertEqual([(x["start"], x["end"]) for x in peak["times"]], [(960, 1380)])
        sell = {r["price"]: [(x["start"], x["end"]) for x in r["times"]] for r in p["sell"]["rates"]}
        self.assertEqual(sell[0.02], [(960, 1080), (1200, 1260)])
        self.assertEqual(sell[0.1], [(1080, 1200)])
        self.assertEqual(sorted(e["type"] for e in p["extras"]), ["daily_credit", "supply"])

    def test_migration_keeps_prices_in_every_minute(self):
        p = t.sanitize_plan(OLD_V1)
        for hh in range(24):
            s = t.price_state(p, at(THU, hh, 15))
            row = next(r for r in OLD_V1["days"]["week"] if t.in_window(hh * 60 + 15, r["start"], r["end"]))
            self.assertAlmostEqual(s["buy"]["price"], row["imp"], places=5, msg=hh)
            self.assertAlmostEqual(s["sell"]["price"], row["exp"], places=5, msg=hh)

    def test_weekend_split_migrates_to_days(self):
        v1 = {"name": "x", "imp": 0.3, "exp": 0.05, "split": True, "days": {
            "week": [{"id": "p", "label": "Peak", "start": 960, "end": 1260, "imp": 0.5, "exp": 0.05}],
            "weekend": [{"id": "q", "label": "Off", "start": 600, "end": 900, "imp": 0.1, "exp": 0.05}]}}
        p = t.sanitize_plan(v1)
        self.assertEqual(t.price_state(p, at(THU, 17))["buy"]["price"], 0.5)
        self.assertEqual(t.price_state(p, at(SAT, 17))["buy"]["price"], 0.3)
        self.assertEqual(t.price_state(p, at(SAT, 12))["buy"]["price"], 0.1)
        self.assertEqual(t.price_state(p, at(THU, 12))["buy"]["price"], 0.3)

    def test_sanitize_is_idempotent(self):
        once = t.sanitize_plan(OLD_V1)
        self.assertEqual(t.sanitize_plan(once), once)
        z = t.globird_zerohero()
        self.assertEqual(t.sanitize_plan(z), z)


class SanitizeTests(unittest.TestCase):
    def test_junk_in_gives_blank_plan(self):
        for junk in (None, "x", 5, [], {}):
            p = t.sanitize_plan(junk)
            self.assertEqual(p["version"], 2)
            self.assertEqual(p["buy"]["rates"], [])

    def test_clamps_and_drops_bad_items(self):
        p = t.sanitize_plan({
            "version": 2, "name": "x" * 200,
            "buy": {"base": {"price": -5}, "rates": [
                {"id": "a", "label": "A", "price": 9999, "times": [{"start": 5000, "end": -20, "days": "funny"}]}, "junk"]},
            "extras": [{"type": "nope"}, {"type": "supply", "amount": 5}, {"type": "supply", "amount": 6}],
            "bat": {"reserve": 500, "windows": [{"kind": "teleport"}, {"kind": "charge", "target": 5, "style": "wild"}]},
        })
        self.assertEqual(len(p["name"]), 60)
        self.assertEqual(p["buy"]["base"]["price"], 0.0)
        self.assertEqual(p["buy"]["rates"][0]["price"], 100)
        self.assertEqual(p["buy"]["rates"][0]["times"][0]["days"], "all")
        self.assertLess(p["buy"]["rates"][0]["times"][0]["start"], 1440)
        self.assertEqual([e["type"] for e in p["extras"]], ["supply"])
        self.assertEqual(p["bat"]["reserve"], 90)
        self.assertEqual(len(p["bat"]["windows"]), 1)
        self.assertEqual((p["bat"]["windows"][0]["target"], p["bat"]["windows"][0]["style"]), (10, "full"))

    def test_cap_defaults(self):
        p = t.sanitize_plan({"version": 2, "extras": [
            {"type": "export_bonus", "price": 0.08, "start": 1080, "end": 1200, "cap_kwh": "", "cap_sensor": ""}]})
        self.assertIsNone(p["extras"][0]["cap_kwh"])
        self.assertIsNone(p["extras"][0]["cap_sensor"])


class BatteryTests(unittest.TestCase):
    def setUp(self):
        self.plan = t.globird_zerohero()

    def test_follow_prices_suggests_cheapest_and_dearest(self):
        w = t.suggest_windows(self.plan)
        self.assertEqual([(x["kind"], x["start"], x["end"]) for x in w], [("charge", 660, 840), ("use", 960, 1380)])

    def test_flat_prices_suggest_nothing(self):
        self.assertEqual(t.suggest_windows(t.blank_plan()), [])

    def test_wrapping_cheapest_block(self):
        plan = t.blank_plan()
        plan["buy"]["rates"] = [
            {"id": "n", "label": "Night", "price": 0.1, "times": [{"start": 1320, "end": 360, "days": "all"}]}]
        w = t.suggest_windows(plan)
        self.assertEqual((w[0]["start"], w[0]["end"]), (1320, 360))

    def test_state_charge_use_hold(self):
        s = t.battery_state(self.plan, at(THU, 12))
        self.assertEqual((s["action"], s["target"], s["style"]), ("charge", 100, "full"))
        self.assertEqual(s["until"], at(THU, 14))
        self.assertEqual(t.battery_state(self.plan, at(THU, 20))["action"], "use")
        self.assertEqual(t.battery_state(self.plan, at(THU, 15))["action"], "hold")

    def test_export_during_bonus_when_switched_on(self):
        self.plan["bat"]["exportBonus"] = True
        s = t.battery_state(self.plan, at(THU, 19))
        self.assertEqual((s["action"], s["stop_at"]), ("export", 20))
        self.assertEqual(s["until"], at(THU, 20))
        self.assertEqual(t.battery_state(self.plan, at(THU, 21))["action"], "use")

    def test_manual_windows_and_days(self):
        self.plan["bat"]["auto"] = False
        self.plan["bat"]["windows"] = [
            {"id": "c", "kind": "charge", "start": 0, "end": 360, "days": "weekends", "target": 80, "style": "gentle", "maxKw": 2},
            {"id": "u", "kind": "use", "start": 1020, "end": 1320, "days": "all"},
        ]
        self.assertEqual(t.battery_state(self.plan, at(SAT, 3))["action"], "charge")
        self.assertEqual(t.battery_state(self.plan, at(THU, 3))["action"], "hold")
        s = t.battery_state(self.plan, at(SAT, 3))
        self.assertEqual((s["target"], s["style"], s["max_kw"]), (80, "gentle", 2))
        self.assertEqual(t.battery_state(self.plan, at(THU, 18))["action"], "use")

    def test_later_window_wins(self):
        self.plan["bat"]["auto"] = False
        self.plan["bat"]["windows"] = [
            {"id": "u", "kind": "use", "start": 960, "end": 1380, "days": "all"},
            {"id": "e", "kind": "export", "start": 1080, "end": 1200, "days": "all", "stopAt": 30},
        ]
        self.assertEqual(t.battery_state(self.plan, at(THU, 17))["action"], "use")
        self.assertEqual(t.battery_state(self.plan, at(THU, 19))["action"], "export")


class TemplateTests(unittest.TestCase):
    def test_templates_are_valid_and_independent(self):
        for name, make in t.TEMPLATES.items():
            a, b = make(), make()
            self.assertEqual(t.sanitize_plan(a), a, name)
            a["name"] = "changed"
            self.assertNotEqual(a["name"], b["name"])


if __name__ == "__main__":
    unittest.main()
