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


def at(y, mo, d, h, mi=0):
    return datetime(y, mo, d, h, mi, tzinfo=TZ)


class PriceTests(unittest.TestCase):
    def setUp(self):
        self.plan = t.globird_zerohero()

    def test_free_window(self):
        s = t.price_state(self.plan, at(2026, 12, 17, 12))
        self.assertEqual(s["label"], "Free")
        self.assertEqual(s["imp"], 0.0)
        self.assertEqual(s["category"], "free")
        self.assertEqual(s["until"], at(2026, 12, 17, 14))
        self.assertEqual(s["next"]["label"], "Standard")
        self.assertEqual(s["next"]["imp"], 0.308)

    def test_standard_between(self):
        s = t.price_state(self.plan, at(2026, 12, 17, 15))
        self.assertTrue(s["standard"])
        self.assertEqual(s["until"], at(2026, 12, 17, 16))
        self.assertEqual(s["next"]["label"], "Peak")

    def test_peak_and_export(self):
        s = t.price_state(self.plan, at(2026, 12, 17, 19, 30))
        self.assertEqual(s["label"], "Peak")
        self.assertAlmostEqual(s["imp"], 0.407)
        self.assertAlmostEqual(s["exp"], 0.02)
        self.assertEqual(s["category"], "peak")
        self.assertEqual(s["until"], at(2026, 12, 17, 23))

    def test_standard_spans_midnight(self):
        s = t.price_state(self.plan, at(2026, 12, 17, 23, 30))
        self.assertTrue(s["standard"])
        self.assertEqual(s["since"], at(2026, 12, 17, 23))
        self.assertEqual(s["until"], at(2026, 12, 18, 11))

    def test_overnight_period(self):
        plan = t.blank_plan()
        plan["days"]["week"] = [{"id": "n", "label": "Night", "start": 1320, "end": 360, "imp": 0.1, "exp": 0.0}]
        s = t.price_state(plan, at(2026, 12, 17, 23))
        self.assertEqual(s["label"], "Night")
        self.assertEqual(s["until"], at(2026, 12, 18, 6))
        s = t.price_state(plan, at(2026, 12, 18, 3))
        self.assertEqual(s["label"], "Night")
        self.assertEqual(s["until"], at(2026, 12, 18, 6))

    def test_later_period_wins_overlap(self):
        plan = t.blank_plan()
        plan["days"]["week"] = [
            {"id": "a", "label": "A", "start": 600, "end": 900, "imp": 0.1, "exp": 0},
            {"id": "b", "label": "B", "start": 720, "end": 780, "imp": 0.0, "exp": 0},
        ]
        self.assertEqual(t.price_state(plan, at(2026, 12, 17, 12, 30))["label"], "B")
        self.assertEqual(t.price_state(plan, at(2026, 12, 17, 11))["label"], "A")
        self.assertEqual(t.price_state(plan, at(2026, 12, 17, 14))["label"], "A")

    def test_weekend_prices(self):
        plan = t.globird_zerohero()
        plan["split"] = True
        plan["days"]["weekend"] = []
        sat = at(2026, 12, 19, 12)  # Saturday
        self.assertTrue(t.price_state(plan, sat)["standard"])
        self.assertEqual(t.price_state(plan, at(2026, 12, 17, 12))["label"], "Free")

    def test_no_periods_is_all_standard(self):
        plan = t.blank_plan()
        s = t.price_state(plan, at(2026, 12, 17, 9))
        self.assertTrue(s["standard"])
        self.assertEqual(s["next"]["label"], "Standard")


class BatteryTests(unittest.TestCase):
    def setUp(self):
        self.plan = t.globird_zerohero()

    def test_suggestion(self):
        wins = t.suggest_windows(self.plan)
        self.assertEqual([w["kind"] for w in wins], ["charge", "use"])
        self.assertEqual((wins[0]["start"], wins[0]["end"]), (660, 840))
        self.assertEqual((wins[1]["start"], wins[1]["end"]), (960, 1380))

    def test_state_follow_prices(self):
        self.assertEqual(t.battery_state(self.plan, at(2026, 12, 17, 12))["action"], "charging")
        self.assertEqual(t.battery_state(self.plan, at(2026, 12, 17, 18))["action"], "discharging")
        self.assertEqual(t.battery_state(self.plan, at(2026, 12, 17, 9))["action"], "holding")

    def test_manual_windows_and_style(self):
        self.plan["bat"]["auto"] = False
        self.plan["bat"]["windows"] = [
            {"id": "c", "kind": "charge", "start": 60, "end": 300, "target": 80, "style": "gentle", "maxKw": 3}
        ]
        s = t.battery_state(self.plan, at(2026, 12, 17, 2))
        self.assertEqual((s["action"], s["target"], s["style"], s["max_kw"]), ("charging", 80, "gentle", 3))
        self.assertEqual(s["until"], at(2026, 12, 17, 5))

    def test_suggestion_merges_split_rows_with_same_price(self):
        plan = t.blank_plan("split")
        plan["imp"] = 0.308
        plan["days"]["week"] = [
            {"id": "a", "label": "Shoulder", "start": 1380, "end": 660, "imp": 0.308, "exp": 0},
            {"id": "b", "label": "Off-peak", "start": 660, "end": 840, "imp": 0.0, "exp": 0},
            {"id": "c", "label": "Shoulder", "start": 840, "end": 960, "imp": 0.308, "exp": 0},
            {"id": "d", "label": "Peak", "start": 960, "end": 1080, "imp": 0.407, "exp": 0.02},
            {"id": "e", "label": "Peak + Super", "start": 1080, "end": 1200, "imp": 0.407, "exp": 0.05},
            {"id": "f", "label": "Peak", "start": 1200, "end": 1380, "imp": 0.407, "exp": 0.0},
        ]
        wins = t.suggest_windows(plan)
        self.assertEqual((wins[0]["start"], wins[0]["end"]), (660, 840))
        self.assertEqual((wins[1]["start"], wins[1]["end"]), (960, 1380))

    def test_suggestion_window_wrapping_midnight(self):
        plan = t.blank_plan("night")
        plan["days"]["week"] = [{"id": "n", "label": "Night", "start": 1320, "end": 360, "imp": 0.1, "exp": 0}]
        wins = t.suggest_windows(plan)
        self.assertEqual((wins[0]["start"], wins[0]["end"]), (1320, 360))

    def test_flat_tariff_has_no_suggestion(self):
        self.assertEqual(t.suggest_windows(t.blank_plan()), [])


class MiscTests(unittest.TestCase):
    def test_credit_window(self):
        plan = t.globird_zerohero()
        self.assertTrue(t.credit_active(plan, at(2026, 12, 17, 19)))
        self.assertFalse(t.credit_active(plan, at(2026, 12, 17, 22)))

    def test_sanitize_clamps_and_cleans(self):
        raw = {
            "name": "x" * 200, "imp": "-5", "exp": "abc",
            "days": {"week": [{"label": "a", "start": 99999, "end": -3, "imp": "0.5"}, "junk"]},
            "bat": {"reserve": 500, "windows": [{"kind": "charge", "start": 1, "end": 2, "target": 5, "style": "bogus"}]},
        }
        p = t.sanitize_plan(raw)
        self.assertEqual(len(p["name"]), 60)
        self.assertEqual(p["imp"], 0.0)
        self.assertEqual(p["days"]["week"][0]["start"], 1440)
        self.assertEqual(p["days"]["week"][0]["end"], 0)
        self.assertEqual(p["bat"]["reserve"], 90)
        w = p["bat"]["windows"][0]
        self.assertEqual((w["target"], w["style"]), (10, "full"))

    def test_templates_survive_sanitize(self):
        for name, fn in t.TEMPLATES.items():
            self.assertEqual(t.sanitize_plan(fn())["imp"], fn()["imp"], name)


if __name__ == "__main__":
    unittest.main()
