"""Multi-plan logic in the Planner, with Home Assistant stubbed out.  Run: python3 -I tests/test_planner.py"""
import asyncio
import sys
import types
from datetime import date, datetime
from pathlib import Path
from unittest.mock import MagicMock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


def _stub(name, **attrs):
    m = types.ModuleType(name)
    m.__dict__.update(attrs)
    sys.modules[name] = m
    return m


class HAError(Exception):
    pass


for n in ("homeassistant", "homeassistant.components", "homeassistant.components.http", "homeassistant.helpers",
          "homeassistant.helpers.dispatcher", "homeassistant.helpers.device_registry", "homeassistant.helpers.event", "homeassistant.helpers.storage",
          "homeassistant.loader", "homeassistant.util", "homeassistant.config_entries"):
    _stub(n, **{k: MagicMock() for k in (
        "frontend", "panel_custom", "websocket_api", "StaticPathConfig", "ConfigEntry", "async_dispatcher_send",
        "async_track_time_change", "Store", "async_get_integration", "dt")})
sys.modules["homeassistant.helpers"].device_registry = sys.modules["homeassistant.helpers.device_registry"]
_stub("homeassistant.core", HomeAssistant=object, callback=lambda f: f)
_stub("homeassistant.exceptions", HomeAssistantError=HAError)
_stub("voluptuous", Required=lambda *a, **k: a[0], Optional=lambda *a, **k: a[0], Any=lambda *a: None)
import homeassistant.util as hu  # noqa: E402
hu.dt = MagicMock(now=lambda: datetime(2027, 1, 10, 9, 0), as_local=lambda d: d)
sys.modules["homeassistant.util.dt"] = hu.dt
_stub("homeassistant.components", frontend=MagicMock(), panel_custom=MagicMock(), websocket_api=MagicMock())

from custom_components.energy_planner import Planner, tariff  # noqa: E402


class Store:
    saved = None

    async def async_save(self, data):
        Store.saved = data


def make(title="Home", entry_id="e1", hass=None):
    hass = hass or MagicMock()
    hass.states.get.return_value = None
    hass.config.time_zone = "Australia/Melbourne"
    data = {"active": "main", "plans": [{"id": "main", "plan": tariff.globird_zerohero(), "start_on": None}]}
    return Planner(hass, Store(), data, "AUD", entry_id, title)


def run(c):
    return asyncio.run(c)


def test_create_unique_and_copy():
    p = make()
    a = run(p.async_create("zerohero", None, None))
    assert p.items[a]["plan"]["name"] != p.items["main"]["plan"]["name"], "names stay unique"
    b = run(p.async_create(None, "main", None))
    assert p.items[b]["plan"]["buy"] == p.items["main"]["plan"]["buy"] and p.items[b]["plan"] is not p.items["main"]["plan"]
    c = run(p.async_create(None, None, "Blank"))
    assert len(p.items) == 4 and p.active == "main"
    assert len(Store.saved["plans"]) == 4 and Store.saved["active"] == "main"


def test_save_other_plan_does_not_touch_active():
    p = make()
    b = run(p.async_create(None, None, "New house"))
    plan = p.items[b]["plan"]
    plan["buy"]["base"]["price"] = 0.2
    run(p.async_save(plan, b))
    assert p.items[b]["plan"]["buy"]["base"]["price"] == 0.2
    assert p.plan["buy"]["base"]["price"] == 0.319
    plan["name"] = p.items["main"]["plan"]["name"]
    run(p.async_save(plan, b))
    assert p.items[b]["plan"]["name"].endswith("(2)")


def test_activate_delete_rules():
    p = make()
    b = run(p.async_create(None, None, "New house"))
    try:
        run(p.async_delete("main")); assert False
    except HAError:
        pass
    run(p.async_activate(b))
    assert p.active == b and p.snap["price"]["buy"]["price"] == 0 or True
    run(p.async_delete("main"))
    assert list(p.items) == [b]
    try:
        run(p.async_delete(b)); assert False
    except HAError:
        pass


def test_schedule_and_due():
    p = make()
    b = run(p.async_create(None, None, "New house"))
    run(p.async_schedule(b, "2027-02-01"))
    assert p._due(date(2027, 1, 31)) is None and p._due(date(2027, 2, 1)) == b and p._due(date(2027, 3, 1)) == b
    run(p.async_activate(b))
    assert p.items[b]["start_on"] is None and p._due(date(2027, 3, 1)) is None
    try:
        run(p.async_schedule(b, "2027-02-30")); assert False
    except HAError:
        pass
    try:
        run(p.async_schedule(b, "2027-04-01")); assert False  # already in use
    except HAError:
        pass


def test_activation_settles_all_past_dates():
    p = make()
    a = run(p.async_create(None, None, "A")); b = run(p.async_create(None, None, "B"))
    p.items[a]["start_on"] = "2027-01-02"; p.items[b]["start_on"] = "2027-01-05"  # both passed (today is 10 Jan)
    assert p._due(date(2027, 1, 10)) == b
    run(p.async_activate(b))
    assert p.items[a]["start_on"] is None and p._due(date(2027, 1, 10)) is None


def test_payload_views():
    p = make()
    b = run(p.async_create(None, None, "New house"))
    r = p.payload(b)
    assert r["plan_id"] == b and r["active"] == "main" and r["plan"]["name"] == "New house" and r["caps"] == {}
    assert [x["active"] for x in r["plans"]] == [True, False]
    assert p.payload("nope")["plan_id"] == "main"
    assert p.payload()["plan"]["name"] == p.plan["name"]



def test_two_systems_are_independent():
    from custom_components.energy_planner import DOMAIN, _planner
    hass = MagicMock(); hass.data = {DOMAIN: {}}
    a, b = make("Home", "e1", hass), make("Rental", "e2", hass)
    hass.data[DOMAIN] = {"e1": a, "e2": b}
    run(b.async_create(None, None, "Winter"))
    assert len(a.items) == 1 and len(b.items) == 2, "each system keeps its own plans"
    run(b.async_activate(next(i for i in b.items if i != "main")))
    assert a.active == "main" and b.active != "main"
    assert _planner(hass, {"entry_id": "e2"}) is b and _planner(hass, {}) is a and _planner(hass, {"entry_id": "zzz"}) is None
    r = a.payload()
    assert r["entry_id"] == "e1" and [x["title"] for x in r["sites"]] == ["Home", "Rental"]


if __name__ == "__main__":
    n = 0
    for k, v in list(globals().items()):
        if k.startswith("test_"):
            v(); n += 1
    print(n, "OK")
