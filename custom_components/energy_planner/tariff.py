"""Pure tariff engine (no Home Assistant imports, so it is unit-testable on its own).

A plan (version 2) has independent layers, because real bills do:

    buy    what you pay per kWh        {base: {id,label,price}, rates: [{id,label,price,times:[{start,end,days}]}]}
    sell   what you earn per kWh       same shape (the bill calls it feed-in / export)
    extras export_bonus (top-up on exports in a window, optional kWh cap), daily_credit, supply
    bat    battery plan: windows of kind charge / use / export, reserve, "follow my prices"

Times are minutes after midnight (0..1440), a window with end <= start wraps past midnight.
Each lane has a base price that fills every gap; later times win where they overlap.
`days` is "all", "weekdays" or "weekends". Prices are in whole currency units per kWh.
Plans saved by version 0.1 / 0.2 (one list of rows carrying both prices) are migrated on load.
"""
from __future__ import annotations

import copy
import secrets
from datetime import date, datetime, timedelta
from typing import Any, Callable

VERSION = 2
DAYS = ("all", "weekdays", "weekends")
BATTERY_KINDS = ("charge", "use", "export")
CHARGE_STYLES = ("full", "solar", "gentle")
EXTRA_TYPES = ("export_bonus", "daily_credit", "supply")
FREE = 0.0005  # at or below this a price counts as free / zero


# ------------------------------------------------------------------ small helpers
def new_id(prefix: str = "r") -> str:
    return prefix + secrets.token_hex(3)


def day_type(d: date) -> str:
    """'wd' for Monday to Friday, 'we' for the weekend."""
    return "we" if d.weekday() >= 5 else "wd"


def day_ok(days: str | None, dt: str) -> bool:
    return not days or days == "all" or (days == "weekdays" and dt == "wd") or (days == "weekends" and dt == "we")


def in_window(minute: int, start: int, end: int) -> bool:
    """True if `minute` is inside [start, end), wrapping past midnight. start == end means all day."""
    if start == end:
        return True
    if end > start:
        return start <= minute < end
    return minute >= start or minute < end


def _minutes(start: int, end: int):
    """Every minute of [start, end) as 0..1439, wrapping past midnight. end may be 1440."""
    if start == end:
        yield from range(1440)
    elif end > start:
        yield from range(start, min(end, 1440))
    else:
        yield from range(start, 1440)
        yield from range(0, end)


def _at(d: date, minute: int, tz) -> datetime:
    return datetime(d.year, d.month, d.day, tzinfo=tz) + timedelta(minutes=minute)


# ------------------------------------------------------------------ templates
def _blank_bat() -> dict[str, Any]:
    return {"connected": False, "auto": True, "reserve": 20, "exportBonus": False, "windows": []}


def blank_plan() -> dict[str, Any]:
    return {
        "version": VERSION,
        "name": "My plan",
        "buy": {"base": {"id": "std", "label": "Standard", "price": 0.30}, "rates": []},
        "sell": {"base": {"id": "fit", "label": "Feed-in", "price": 0.05}, "rates": []},
        "extras": [],
        "bat": _blank_bat(),
    }


def globird_zerohero() -> dict[str, Any]:
    """GloBird ZeroHero as listed on a bill. Check the rates against your own plan."""
    return {
        "version": VERSION,
        "name": "GloBird ZeroHero",
        "buy": {
            "base": {"id": "shoulder", "label": "Shoulder", "price": 0.319},
            "rates": [
                {"id": "peak", "label": "Peak", "price": 0.506, "times": [{"start": 960, "end": 1380, "days": "all"}]},
                {"id": "offpeak", "label": "Off-peak", "price": 0.0, "times": [{"start": 660, "end": 840, "days": "all"}]},
            ],
        },
        "sell": {
            "base": {"id": "fit", "label": "Feed-in", "price": 0.0},
            "rates": [
                {"id": "fit_eve", "label": "Evening feed-in", "price": 0.02,
                 "times": [{"start": 960, "end": 1260, "days": "all"}]}
            ],
        },
        "extras": [
            {"id": "sx", "type": "export_bonus", "label": "Super Export top-up", "price": 0.08,
             "start": 1080, "end": 1200, "days": "all", "cap_kwh": None, "cap_sensor": None},
            {"id": "zh", "type": "daily_credit", "label": "ZeroHero credit", "amount": 1.0,
             "start": 1080, "end": 1200, "days": "all", "limit_kwh_h": 0.03},
            {"id": "sup", "type": "supply", "label": "Daily supply charge", "amount": 1.485},
        ],
        "bat": _blank_bat(),
    }


TEMPLATES: dict[str, Callable[[], dict[str, Any]]] = {"blank": blank_plan, "globird_zerohero": globird_zerohero}


# ------------------------------------------------------------------ migration from version 1
def migrate_v1(v1: dict[str, Any]) -> dict[str, Any]:
    """Turn the old one-row-list plan into layers.

    Every minute of each day type is painted from the rows (later rows win, gaps use the standard
    rates), then runs with the same price are grouped per lane, so a Peak that was split into four
    rows only because the feed-in price changed becomes one buying price again.
    """
    imp0, exp0 = float(v1.get("imp", 0.3)), float(v1.get("exp", 0.0))
    days_cfg = v1.get("days") or {}
    week = days_cfg.get("week") or []
    weekend = days_cfg.get("weekend") if v1.get("split") and days_cfg.get("weekend") is not None else None

    def paint(rows):
        arr = [("Standard", imp0, exp0)] * 1440
        for r in rows:
            cell = (str(r.get("label") or "Price"), float(r.get("imp", imp0)), float(r.get("exp", exp0)))
            s, e = _minute(r.get("start")) % 1440, _minute(r.get("end"))
            for m in _minutes(s, e if e == 1440 else e % 1440):
                arr[m] = cell
        return arr

    paints = {"wd": paint(week), "we": paint(weekend if weekend is not None else week)}

    def build_lane(idx: int, base_id: str, base_label: str, base_price: float, label_for: Callable[[float, list[str]], str]):
        groups: dict[float, dict[str, Any]] = {}
        for dt in ("wd", "we"):
            arr = paints[dt]
            m = 0
            while m < 1440:
                price = round(arr[m][idx], 5)
                n = m
                while n < 1440 and round(arr[n][idx], 5) == price:
                    n += 1
                if abs(price - base_price) >= FREE:
                    g = groups.setdefault(price, {"labels": [], "spans": {"wd": [], "we": []}})
                    g["labels"].extend(arr[k][0] for k in range(m, n))
                    g["spans"][dt].append((m, n))
                m = n
        rates = []
        for price, g in sorted(groups.items(), key=lambda kv: min(s for d in kv[1]["spans"].values() for s, _ in d)):
            counts: dict[str, int] = {}
            for lab in g["labels"]:
                counts[lab] = counts.get(lab, 0) + 1
            label = label_for(price, sorted(counts, key=lambda k: -counts[k]))
            wd, we = g["spans"]["wd"], g["spans"]["we"]
            if wd == we:
                times = [{"start": s, "end": e, "days": "all"} for s, e in wd]
            else:
                times = [{"start": s, "end": e, "days": "weekdays"} for s, e in wd] + [
                    {"start": s, "end": e, "days": "weekends"} for s, e in we
                ]
            rates.append({"id": new_id(), "label": label, "price": price, "times": _join_wrapped(times)})
        return {"base": {"id": base_id, "label": base_label, "price": base_price}, "rates": rates}

    cents = lambda p: ("%g" % round(p * 100, 1)) + "c"  # noqa: E731
    plan = {
        "version": VERSION,
        "name": str(v1.get("name") or "My plan"),
        "buy": build_lane(1, "std", "Standard", imp0, lambda p, labs: labs[0]),
        "sell": build_lane(2, "fit", "Feed-in", exp0, lambda p, labs: "Feed-in " + cents(p)),
        "extras": [],
        "bat": {**_blank_bat(), **{k: v for k, v in (v1.get("bat") or {}).items() if k in _blank_bat()}},
    }
    b = v1.get("bonus") or {}
    if b.get("on"):
        plan["extras"].append({
            "id": new_id("x"), "type": "daily_credit", "label": str(b.get("name") or "Daily credit"),
            "amount": float(b.get("amount", 0)), "start": _minute(b.get("start")), "end": _minute(b.get("end")),
            "days": "all", "limit_kwh_h": float(b.get("limit", 0)),
        })
    s = v1.get("supply") or {}
    if s.get("on"):
        plan["extras"].append(
            {"id": new_id("x"), "type": "supply", "label": "Daily supply charge", "amount": float(s.get("amount", 0))}
        )
    return plan


def _join_wrapped(times: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Join a span ending at midnight with one starting at midnight (same days) into one wrapping span."""
    for a in times:
        if a["end"] == 1440 and a["start"] != 0:
            for b in times:
                if b is not a and b["start"] == 0 and b["days"] == a["days"] and b["end"] != 1440:
                    a["end"] = b["end"]
                    return _join_wrapped([t for t in times if t is not b])
    return times


# ------------------------------------------------------------------ sanitising (the only gate for saved data)
def _num(v: Any, lo: float, hi: float, default: float) -> float:
    try:
        n = float(v)
    except (TypeError, ValueError):
        return default
    return min(max(n, lo), hi) if n == n else default


def _minute(v: Any, default: int = 0) -> int:
    try:
        return int(round(float(v)))
    except (TypeError, ValueError):
        return default


def _clean_lane(raw: Any, base_label: str, base_price: float, base_id: str) -> dict[str, Any]:
    raw = raw if isinstance(raw, dict) else {}
    b = raw.get("base") if isinstance(raw.get("base"), dict) else {}
    base = {
        "id": str(b.get("id") or base_id)[:40],
        "label": str(b.get("label") or base_label)[:40],
        "price": round(_num(b.get("price"), 0, 100, base_price), 5),
    }
    rates, seen = [], {base["id"]}
    for r in raw.get("rates") or []:
        if not isinstance(r, dict):
            continue
        rid = str(r.get("id") or new_id())[:40]
        if rid in seen:
            rid = new_id()
        seen.add(rid)
        times = []
        for t in r.get("times") or []:
            if not isinstance(t, dict):
                continue
            start = _minute(t.get("start")) % 1440
            end = _minute(t.get("end"))
            end = 1440 if end >= 1440 and start != 0 else end % 1440
            times.append({"start": start, "end": end, "days": t.get("days") if t.get("days") in DAYS else "all"})
        rates.append({
            "id": rid,
            "label": str(r.get("label") or "Price")[:40],
            "price": round(_num(r.get("price"), 0, 100, 0.0), 5),
            "times": times,
        })
    return {"base": base, "rates": rates}


def _clean_extra(x: Any) -> dict[str, Any] | None:
    if not isinstance(x, dict) or x.get("type") not in EXTRA_TYPES:
        return None
    out: dict[str, Any] = {
        "id": str(x.get("id") or new_id("x"))[:40], "type": x["type"], "label": str(x.get("label") or "Extra")[:40]
    }
    if x["type"] == "supply":
        out["amount"] = round(_num(x.get("amount"), 0, 1000, 0.0), 5)
        return out
    out["start"] = _minute(x.get("start")) % 1440
    out["end"] = _minute(x.get("end")) % 1440
    out["days"] = x.get("days") if x.get("days") in DAYS else "all"
    if x["type"] == "export_bonus":
        out["price"] = round(_num(x.get("price"), 0, 100, 0.0), 5)
        cap = x.get("cap_kwh")
        out["cap_kwh"] = round(_num(cap, 0.1, 100000, 5.0), 3) if cap not in (None, "", 0) else None
        sensor = x.get("cap_sensor")
        out["cap_sensor"] = str(sensor)[:120] if sensor else None
    else:
        out["amount"] = round(_num(x.get("amount"), 0, 1000, 0.0), 5)
        out["limit_kwh_h"] = round(_num(x.get("limit_kwh_h"), 0, 1000, 0.0), 5)
    return out


def _clean_window(w: Any) -> dict[str, Any] | None:
    if not isinstance(w, dict) or w.get("kind") not in BATTERY_KINDS:
        return None
    out: dict[str, Any] = {
        "id": str(w.get("id") or new_id("b"))[:40],
        "kind": w["kind"],
        "start": _minute(w.get("start")) % 1440,
        "end": _minute(w.get("end")) % 1440,
        "days": w.get("days") if w.get("days") in DAYS else "all",
    }
    mk = w.get("maxKw")
    if w["kind"] == "charge":
        out["target"] = int(_num(w.get("target"), 10, 100, 100))
        out["style"] = w.get("style") if w.get("style") in CHARGE_STYLES else "full"
        out["maxKw"] = round(_num(mk, 0.1, 100, 5.0), 2) if mk not in (None, "") else None
    elif w["kind"] == "export":
        out["stopAt"] = int(_num(w.get("stopAt"), 0, 95, 20))
        out["maxKw"] = round(_num(mk, 0.1, 100, 5.0), 2) if mk not in (None, "") else None
    return out


def sanitize_plan(plan: Any) -> dict[str, Any]:
    """Return a clean version-2 plan from anything we may have saved or been sent."""
    if not isinstance(plan, dict):
        return blank_plan()
    if plan.get("version") != VERSION:
        plan = migrate_v1(plan) if ("days" in plan or "imp" in plan) else blank_plan()
    extras, seen_supply = [], False
    for x in plan.get("extras") or []:
        e = _clean_extra(x)
        if not e or (e["type"] == "supply" and seen_supply):
            continue  # at most one supply charge
        seen_supply = seen_supply or e["type"] == "supply"
        extras.append(e)
    b = plan.get("bat") if isinstance(plan.get("bat"), dict) else {}
    return {
        "version": VERSION,
        "name": str(plan.get("name") or "My plan")[:60],
        "buy": _clean_lane(plan.get("buy"), "Standard", 0.30, "std"),
        "sell": _clean_lane(plan.get("sell"), "Feed-in", 0.05, "fit"),
        "extras": extras,
        "bat": {
            "connected": bool(b.get("connected")),
            "auto": bool(b.get("auto", True)),
            "reserve": int(_num(b.get("reserve"), 0, 90, 20)),
            "exportBonus": bool(b.get("exportBonus")),
            "windows": [w for w in (_clean_window(x) for x in b.get("windows") or []) if w],
        },
    }


# ------------------------------------------------------------------ lanes
def lane_array(lane: dict[str, Any], dt: str) -> list[str]:
    """Which rate id applies in each minute of a day of type `dt` ('wd' or 'we')."""
    arr = [lane["base"]["id"]] * 1440
    for r in lane["rates"]:
        for t in r["times"]:
            if day_ok(t["days"], dt):
                for m in _minutes(t["start"], t["end"]):
                    arr[m] = r["id"]
    return arr


def rate_by_id(lane: dict[str, Any], rid: str) -> dict[str, Any]:
    if rid == lane["base"]["id"]:
        return lane["base"]
    return next((r for r in lane["rates"] if r["id"] == rid), lane["base"])


def _runs(arr: list[str]) -> list[tuple[int, int, str]]:
    out, s = [], 0
    for i in range(1, 1441):
        if i == 1440 or arr[i] != arr[s]:
            out.append((s, i, arr[s]))
            s = i
    return out


def day_schedule(plan: dict[str, Any], d: date) -> dict[str, list[dict[str, Any]]]:
    """Today's blocks for each lane: {'buy': [...], 'sell': [...]} with start, end, label and price."""
    dt = day_type(d)
    out = {}
    for key in ("buy", "sell"):
        lane = plan[key]
        out[key] = [
            {"start": s, "end": e, "label": rate_by_id(lane, rid)["label"], "price": rate_by_id(lane, rid)["price"]}
            for s, e, rid in _runs(lane_array(lane, dt))
        ]
    return out


def category(lane: dict[str, Any], price: float, kind: str) -> str:
    base = lane["base"]["price"]
    if kind == "buy":
        if price <= FREE:
            return "free"
        if price < base - 0.001:
            return "cheap"
        if price > base + 0.001:
            return "peak"
        return "standard"
    if price <= FREE:
        return "none"
    return "earn" if price > base + 0.001 else "standard"


def _lane_state(lane: dict[str, Any], kind: str, now: datetime) -> dict[str, Any]:
    arrs = {"wd": lane_array(lane, "wd"), "we": lane_array(lane, "we")}

    def rid_at(t: datetime) -> str:
        return arrs[day_type(t.date())][t.hour * 60 + t.minute]

    floor = now.replace(second=0, microsecond=0)
    cur = rid_at(floor)
    until = since = None
    for k in range(1, 3 * 1440):
        t = floor + timedelta(minutes=k)
        if rid_at(t) != cur:
            until = t
            break
    for k in range(1, 3 * 1440):
        t = floor - timedelta(minutes=k)
        if rid_at(t) != cur:
            since = t + timedelta(minutes=1)
            break
    rate = rate_by_id(lane, cur)
    nxt = None
    if until is not None:
        nr = rate_by_id(lane, rid_at(until))
        nxt = {"label": nr["label"], "price": nr["price"], "at": until}
    return {
        "rate_id": cur,
        "label": rate["label"],
        "price": rate["price"],
        "standard": cur == lane["base"]["id"],
        "category": category(lane, rate["price"], kind),
        "since": since,
        "until": until,
        "next": nxt,
    }


def active_bonuses(plan: dict[str, Any], now: datetime, allowed: set[str] | None = None) -> list[dict[str, Any]]:
    """Export top-ups whose window is open now (and, if `allowed` is given, still inside their kWh cap)."""
    dt, minute = day_type(now.date()), now.hour * 60 + now.minute
    return [
        x for x in plan["extras"]
        if x["type"] == "export_bonus" and day_ok(x["days"], dt) and in_window(minute, x["start"], x["end"])
        and (allowed is None or x["id"] in allowed)
    ]


def credit_active(plan: dict[str, Any], now: datetime) -> bool:
    dt, minute = day_type(now.date()), now.hour * 60 + now.minute
    return any(
        x["type"] == "daily_credit" and day_ok(x["days"], dt) and in_window(minute, x["start"], x["end"])
        for x in plan["extras"]
    )


def supply_amount(plan: dict[str, Any]) -> float:
    return round(sum(x["amount"] for x in plan["extras"] if x["type"] == "supply"), 5)


def price_state(plan: dict[str, Any], now: datetime, bonus_allowed: set[str] | None = None) -> dict[str, Any]:
    buy = _lane_state(plan["buy"], "buy", now)
    sell = _lane_state(plan["sell"], "sell", now)
    bonus = active_bonuses(plan, now, bonus_allowed)
    sell["bonus"] = [{"id": x["id"], "label": x["label"], "price": x["price"]} for x in bonus]
    sell["total"] = round(sell["price"] + sum(x["price"] for x in bonus), 5)
    return {"buy": buy, "sell": sell}


# ------------------------------------------------------------------ battery
def suggest_windows(plan: dict[str, Any], dt: str = "wd") -> list[dict[str, Any]]:
    """Follow my prices: charge in the cheapest buying block, use the battery in the dearest.
    With "also export during my bonus window" on, export during each export top-up too."""
    lane = plan["buy"]
    runs = _runs(lane_array(lane, dt))
    if len(runs) > 1 and runs[0][2] == runs[-1][2]:  # join across midnight
        last = runs.pop()
        runs[0] = (last[0], runs[0][1], runs[0][2])
    out: list[dict[str, Any]] = []
    if len({r[2] for r in runs}) >= 2:
        def length(r):
            return ((r[1] % 1440) - r[0]) % 1440 or 1440

        def price(r):
            return rate_by_id(lane, r[2])["price"]

        cheap = sorted(runs, key=lambda r: (price(r), -length(r)))[0]
        dear = sorted(runs, key=lambda r: (-price(r), -length(r)))[0]
        out.append({"id": "auto_charge", "kind": "charge", "start": cheap[0], "end": cheap[1] % 1440, "days": "all",
                    "target": 100, "style": "full", "maxKw": None})
        if price(dear) > price(cheap):
            out.append({"id": "auto_use", "kind": "use", "start": dear[0], "end": dear[1] % 1440, "days": "all"})
    if plan["bat"].get("exportBonus"):
        for x in plan["extras"]:
            if x["type"] == "export_bonus" and day_ok(x["days"], dt):
                out.append({"id": "auto_export_" + x["id"], "kind": "export", "start": x["start"], "end": x["end"],
                            "days": "all", "stopAt": plan["bat"]["reserve"], "maxKw": None})
    return out


def battery_windows(plan: dict[str, Any], dt: str) -> list[dict[str, Any]]:
    bat = plan["bat"]
    return suggest_windows(plan, dt) if bat["auto"] else bat["windows"]


def battery_state(plan: dict[str, Any], now: datetime) -> dict[str, Any]:
    """What the plan wants the battery to do right now. Later windows win where they overlap."""
    dt, minute = day_type(now.date()), now.hour * 60 + now.minute
    reserve = plan["bat"]["reserve"]
    hit = None
    for w in battery_windows(plan, dt):
        if day_ok(w.get("days"), dt) and in_window(minute, w["start"], w["end"]):
            hit = w
    out = {"action": "hold", "target": None, "reserve": reserve, "style": None, "max_kw": None, "stop_at": None, "until": None}
    if hit is None:
        return out
    until = _at(now.date(), hit["end"] % 1440, now.tzinfo)
    if until <= now:
        until += timedelta(days=1)
    out.update(
        action=hit["kind"],
        until=until,
        max_kw=hit.get("maxKw") if hit["kind"] != "use" else None,
        target=hit.get("target") if hit["kind"] == "charge" else None,
        style=hit.get("style", "full") if hit["kind"] == "charge" else None,
        stop_at=hit.get("stopAt", reserve) if hit["kind"] == "export" else None,
    )
    return out


def clone(plan: dict[str, Any]) -> dict[str, Any]:
    return copy.deepcopy(plan)
