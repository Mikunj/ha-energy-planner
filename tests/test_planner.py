"""Plans as subentries: setup, migration from one plan, add/copy/rename/delete, lookups.

Home Assistant is replaced by small fakes, so this runs without it:  python3 -I tests/test_planner.py
"""
from __future__ import annotations

import asyncio
import sys
import types
import uuid
from datetime import datetime
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


def _stub(name, **attrs):
    m = sys.modules.get(name) or types.ModuleType(name)
    m.__dict__.update(attrs)
    sys.modules[name] = m
    return m


class HAError(Exception):
    pass


class ConfigSubentry:
    def __init__(self, *, data, subentry_type, title, unique_id, subentry_id=None):
        self.data, self.subentry_type, self.title, self.unique_id = data, subentry_type, title, unique_id
        self.subentry_id = subentry_id or uuid.uuid4().hex


def replace(sub, **kw):
    return ConfigSubentry(**{**sub.__dict__, **kw})


STORES: dict[str, object] = {}


class Store:
    def __init__(self, hass, version, key):
        self.key = key

    async def async_load(self):
        return STORES.get(self.key)

    async def async_save(self, data):
        import copy
        STORES[self.key] = copy.deepcopy(data)

    async def async_remove(self):
        STORES.pop(self.key, None)


REG = {}  # (domain, unique_id) -> entity_id


class RegEntry:
    def __init__(self, entity_id, unique_id, original_name):
        self.entity_id, self.unique_id, self.original_name = entity_id, unique_id, original_name


ENTS: dict[str, RegEntry] = {}  # entity_id -> entry


class EntityRegistry:
    def async_get_entity_id(self, domain, platform, unique_id):
        return REG.get(unique_id)

    def async_get(self, entity_id):
        return ENTS.get(entity_id)

    def async_update_entity(self, entity_id, *, new_entity_id):
        e = ENTS.pop(entity_id); e.entity_id = new_entity_id; ENTS[new_entity_id] = e


DEVICES = {}


class DeviceRegistry:
    def async_get(self, device_id):
        return DEVICES.get(device_id)


_stub("homeassistant")
_stub("homeassistant.components", frontend=MagicMock(), panel_custom=MagicMock(async_register_panel=AsyncMock()), websocket_api=MagicMock())
_stub("homeassistant.components.http", StaticPathConfig=MagicMock())
_stub("homeassistant.config_entries", ConfigEntry=object, ConfigSubentry=ConfigSubentry)
_stub("homeassistant.core", HomeAssistant=object, callback=lambda f: f)
_stub("homeassistant.exceptions", HomeAssistantError=HAError)
dr = _stub("homeassistant.helpers.device_registry", async_get=lambda hass: DeviceRegistry())
er = _stub("homeassistant.helpers.entity_registry", async_get=lambda hass: EntityRegistry(), async_entries_for_config_entry=lambda reg, eid: list(ENTS.values()))
_stub("homeassistant.helpers", device_registry=dr, entity_registry=er)
_stub("homeassistant.helpers.dispatcher", async_dispatcher_send=lambda *a: None)
_stub("homeassistant.helpers.event", async_track_time_change=lambda *a, **k: (lambda: None))
_stub("homeassistant.helpers.storage", Store=Store)
_stub("homeassistant.loader", async_get_integration=AsyncMock())
dt = MagicMock(now=lambda: datetime(2027, 1, 10, 9, 0), as_local=lambda d: d)
_stub("homeassistant.util", dt=dt, slugify=lambda x: "".join(c if c.isalnum() else "_" for c in x.lower()).strip("_"))
_stub("voluptuous", Required=lambda *a, **k: a[0], Optional=lambda *a, **k: a[0], Any=lambda *a: None)

import custom_components.energy_planner as ep  # noqa: E402
from custom_components.energy_planner import DOMAIN, tariff  # noqa: E402


class Entry:
    def __init__(self, version=2, subentries=()):
        self.entry_id = "ENTRY"
        self.version = version
        self.data = {"currency": "AUD"}
        self.options = {}
        self.subentries = {s.subentry_id: s for s in subentries}

    def get_subentries_of_type(self, t):
        return [s for s in self.subentries.values() if s.subentry_type == t]

    def async_on_unload(self, f):
        pass

    def add_update_listener(self, f):
        return lambda: None


class ConfigEntries:
    """Just enough of hass.config_entries: subentry changes, and reload re-running setup."""

    def __init__(self, hass, entry):
        self.hass, self.entry = hass, entry

    def async_add_subentry(self, entry, sub):
        entry.subentries[sub.subentry_id] = sub
        return True

    def async_remove_subentry(self, entry, sid):
        entry.subentries.pop(sid)
        return True

    def async_update_subentry(self, entry, sub, *, title):
        entry.subentries[sub.subentry_id] = replace(sub, title=title)
        return True

    def async_update_entry(self, entry, *, version):
        entry.version = version

    async def async_unload_platforms(self, entry, platforms):
        return True

    async def async_forward_entry_setups(self, entry, platforms):
        return None

    async def async_reload(self, entry_id):
        await ep.async_unload_entry(self.hass, self.entry)
        await ep.async_setup_entry(self.hass, self.entry)


def boot(entry):
    hass = MagicMock()
    hass.data = {DOMAIN: {"js_url": "/x.js"}}
    hass.states.get.return_value = None
    hass.config.time_zone = "Australia/Melbourne"
    hass.config_entries = ConfigEntries(hass, entry)
    return hass


def run(c):
    return asyncio.run(c)


def fresh(template="globird_zerohero"):
    STORES.clear()
    sub = ConfigSubentry(data={"template": template}, subentry_type="plan", title="GloBird ZeroHero", unique_id=None)
    entry = Entry(subentries=[sub])
    hass = boot(entry)
    run(ep.async_setup_entry(hass, entry))
    return hass, entry


def hub(hass):
    return ep._hub(hass)


def test_new_install_has_one_plan_from_the_template():
    hass, entry = fresh()
    h = hub(hass)
    (p,) = h.planners.values()
    assert p.plan["buy"]["base"]["price"] == 0.319 and p.prefix == p.plan_id
    assert list(STORES["energy_planner.plans"]["plans"]) == [p.plan_id]


def test_migration_keeps_the_old_entity_ids():
    STORES.clear()
    old = tariff.globird_zerohero()
    old["buy"]["base"]["price"] = 0.3
    STORES["energy_planner.plan"] = old
    entry = Entry(version=1)
    hass = boot(entry)
    assert run(ep.async_migrate_entry(hass, entry)) and entry.version == 2
    run(ep.async_setup_entry(hass, entry))
    (p,) = hub(hass).planners.values()
    assert p.prefix == "ENTRY", "the first plan keeps unique ids like ENTRY_import_price, so its entity ids stay"
    assert p.plan["buy"]["base"]["price"] == 0.3 and p.title == "GloBird ZeroHero"


def test_unlimited_plans_each_with_their_own_sensors():
    hass, entry = fresh()
    ids = [run(hub(hass).async_create("blank", None, None)) for _ in range(5)]
    h = hub(hass)
    assert len(h.planners) == 6 and len(set(p.prefix for p in h.planners.values())) == 6
    assert len({p.title for p in h.planners.values()}) == 6, "names stay unique: New plan, New plan (2)..."
    assert all(h.planners[i].plan["buy"]["rates"] == [] for i in ids)


def test_copy_and_independent_edits():
    hass, entry = fresh()
    first = next(iter(hub(hass).planners))
    c = run(hub(hass).async_create(None, first, None))
    h = hub(hass)
    assert h.planners[c].title == "GloBird ZeroHero copy" and h.planners[c].plan["buy"] == h.planners[first].plan["buy"]
    plan = h.planners[c].plan
    plan["buy"]["base"]["price"] = 0.25
    run(h.async_save(c, plan))
    h = hub(hass)
    assert h.planners[c].plan["buy"]["base"]["price"] == 0.25 and h.planners[first].plan["buy"]["base"]["price"] == 0.319


def test_rename_follows_to_the_device_and_survives_reload():
    hass, entry = fresh()
    pid = next(iter(hub(hass).planners))
    plan = hub(hass).planners[pid].plan
    plan["name"] = "New house"
    run(hub(hass).async_save(pid, plan))
    assert entry.subentries[pid].title == "New house" and hub(hass).planners[pid].title == "New house"
    other = run(hub(hass).async_create("blank", None, "New house"))
    assert hub(hass).planners[other].title == "New house (2)"


def test_delete_rules():
    hass, entry = fresh()
    first = next(iter(hub(hass).planners))
    try:
        run(hub(hass).async_delete(first)); assert False, "the last plan can't go"
    except HAError:
        pass
    other = run(hub(hass).async_create("blank", None, None))
    run(hub(hass).async_delete(first))
    assert list(hub(hass).planners) == [other] and list(STORES["energy_planner.plans"]["plans"]) == [other]


def test_lookup_never_falls_back_to_another_plan():
    hass, entry = fresh()
    h = hub(hass)
    pid = next(iter(h.planners))
    assert h.get() is h.planners[pid] and h.get(pid) is h.planners[pid]
    assert h.get("gone") is None and h.get(None, "no-device") is None
    DEVICES["dev1"] = MagicMock(identifiers={(DOMAIN, h.planners[pid].prefix)})
    assert h.get(None, "dev1") is h.planners[pid]


def test_payload_lists_plans_and_their_sensors():
    hass, entry = fresh()
    h = hub(hass)
    pid = next(iter(h.planners))
    REG[f"{h.planners[pid].prefix}_import_price"] = "sensor.globird_zerohero_buy_price"
    r = h.payload(h.planners[pid])
    assert r["plan_id"] == pid and r["plans"][0]["entities"]["buy"] == "sensor.globird_zerohero_buy_price"
    assert "active" not in r, "no plan is 'the active one'"


def test_settings_changes_reload_but_our_own_do_not_twice():
    hass, entry = fresh()
    h = hub(hass)
    reloads = []
    hass.config_entries.async_reload = AsyncMock(side_effect=lambda i: reloads.append(i))
    run(ep._entry_changed(hass, entry))
    assert reloads == [], "nothing changed"
    sub = ConfigSubentry(data={"template": "blank"}, subentry_type="plan", title="From settings", unique_id=None)
    entry.subentries[sub.subentry_id] = sub
    run(ep._entry_changed(hass, entry))
    assert reloads == ["ENTRY"], "a plan added in Settings reloads"
    h.self_reload = True
    run(ep._entry_changed(hass, entry))
    assert reloads == ["ENTRY"], "our own change already reloads"



def test_rename_can_also_change_the_sensor_ids():
    hass, entry = fresh()
    h = hub(hass)
    pid = next(iter(h.planners)); pre = h.planners[pid].prefix
    ENTS.clear()
    for eid, key, name in [("sensor.globird_zerohero_buy_price", "import_price", "Buy price"), ("binary_sensor.globird_zerohero_free_power", "free_power", "Free power"),
                           ("sensor.other_buy_price", "xx_import_price", "Buy price")]:
        ENTS[eid] = RegEntry(eid, f"{pre}_{key}" if not key.startswith("xx") else key, name)
    ENTS["sensor.new_house_buy_price"] = RegEntry("sensor.new_house_buy_price", "someone_else", "Buy price")  # taken already
    plan = dict(h.planners[pid].plan); plan["name"] = "New house"
    run(h.async_save(pid, plan))  # a plain rename keeps the ids
    assert "sensor.globird_zerohero_buy_price" in ENTS
    plan = dict(hub(hass).planners[pid].plan)
    run(hub(hass).async_save(pid, plan, "new_house"))
    assert "sensor.new_house_buy_price_2" in ENTS and "binary_sensor.new_house_free_power" in ENTS
    assert "sensor.other_buy_price" in ENTS, "other plans' sensors are left alone"



def test_new_plan_with_chosen_name_and_sensor_ids():
    hass, entry = fresh()
    ENTS.clear()
    orig = ep.Hub.rename_entity_ids
    calls = []
    ep.Hub.rename_entity_ids = lambda self, p, base=None: calls.append((p.title, base))
    try:
        a = run(hub(hass).async_create("blank", None, "Beach house", "beach"))
        b = run(hub(hass).async_create("blank", None, "Flat", "flat"))
    finally:
        ep.Hub.rename_entity_ids = orig
    assert hub(hass).planners[a].title == "Beach house" and calls == [("Beach house", "beach")], "ids only change when they differ from the name"


if __name__ == "__main__":
    n = 0
    for k, v in list(globals().items()):
        if k.startswith("test_"):
            v(); n += 1
    print(n, "OK")
