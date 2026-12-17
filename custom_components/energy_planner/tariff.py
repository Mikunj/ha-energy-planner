"""Pure tariff and battery-schedule logic. No Home Assistant imports.

Times are minutes from midnight (0-1440). Prices are currency per kWh.
A period whose end is <= its start wraps past midnight.
"""
from __future__ import annotations

import copy
from datetime import date, datetime, timedelta
from typing import Any

BATTERY_STYLES = ("full", "solar", "gentle")


# ---------------------------------------------------------------- plan model
def blank_plan(name: str = "My plan") -> dict[str, Any]:
    return {
        "name": name,
        "imp": 0.30,
        "exp": 0.0,
        "split": False,
        "days": {"week": [], "weekend": None},
        "bonus": {
            "on": False,
            "name": "Daily credit",
            "amount": 1.0,
            "start": 1080,
            "end": 1260,
            "limit": 0.03,
        },
        "supply": {"on": False, "amount": 0.0},
        "bat": {
            "connected": False,
            "auto": True,
            "reserve": 20,
            "windows": [],
        },
    }


def globird_zerohero() -> dict[str, Any]:
    plan = blank_plan("GloBird ZeroHero")
    plan["imp"] = 0.308
    plan["exp"] = 0.0
    plan["days"]["week"] = [
        {"id": "free", "label": "Free", "start": 660, "end": 840, "imp": 0.0, "exp": 0.0},
        {"id": "peak", "label": "Peak", "start": 960, "end": 1380, "imp": 0.407, "exp": 0.02},
    ]
    plan["bonus"] = {
        "on": True,
        "name": "ZeroHero credit",
        "amount": 1.0,
        "start": 1080,
        "end": 1260,
        "limit": 0.03,
    }
    return plan


TEMPLATES = {"blank": blank_plan, "globird_zerohero": globird_zerohero}


def _num(v: Any, default: float = 0.0) -> float:
    try:
        return float(v)
    except (TypeError, ValueError):
        return default


def _minute(v: Any, default: int = 0) -> int:
    try:
        return max(0, min(1440, int(v)))
    except (TypeError, ValueError):
        return default


def sanitize_plan(raw: dict[str, Any]) -> dict[str, Any]:
    """Return a clean copy of a plan from untrusted input (the panel)."""
    base = blank_plan()
    plan = copy.deepcopy(base)
    plan["name"] = str(raw.get("name") or base["name"])[:60]
    plan["imp"] = max(0.0, _num(raw.get("imp"), base["imp"]))
    plan["exp"] = max(0.0, _num(raw.get("exp"), base["exp"]))
    plan["split"] = bool(raw.get("split"))

    def periods(items: Any) -> list[dict[str, Any]]:
        out = []
        for i, p in enumerate(items or []):
            if not isinstance(p, dict):
                continue
            out.append(
                {
                    "id": str(p.get("id") or f"p{i}")[:20],
                    "label": str(p.get("label") or "Custom")[:40],
                    "start": _minute(p.get("start")),
                    "end": _minute(p.get("end")),
                    "imp": max(0.0, _num(p.get("imp"))),
                    "exp": max(0.0, _num(p.get("exp"))),
                }
            )
        return out

    days = raw.get("days") or {}
    plan["days"]["week"] = periods(days.get("week"))
    wk = days.get("weekend")
    plan["days"]["weekend"] = periods(wk) if wk is not None else None

    b = raw.get("bonus") or {}
    plan["bonus"] = {
        "on": bool(b.get("on")),
        "name": str(b.get("name") or "Daily credit")[:40],
        "amount": max(0.0, _num(b.get("amount"), 1.0)),
        "start": _minute(b.get("start"), 1080),
        "end": _minute(b.get("end"), 1260),
        "limit": max(0.0, _num(b.get("limit"), 0.03)),
    }
    s = raw.get("supply") or {}
    plan["supply"] = {"on": bool(s.get("on")), "amount": max(0.0, _num(s.get("amount")))}

    bat = raw.get("bat") or {}
    wins = []
    for i, w in enumerate(bat.get("windows") or []):
        if not isinstance(w, dict):
            continue
        kind = "charge" if w.get("kind") == "charge" else "use"
        win = {
            "id": str(w.get("id") or f"b{i}")[:20],
            "kind": kind,
            "start": _minute(w.get("start")),
            "end": _minute(w.get("end")),
        }
        if kind == "charge":
            win["target"] = max(10, min(100, _minute(w.get("target"), 100)))
            style = w.get("style")
            win["style"] = style if style in BATTERY_STYLES else "full"
            mk = w.get("maxKw")
            win["maxKw"] = max(0.0, _num(mk)) or None if mk not in (None, "") else None
        wins.append(win)
    plan["bat"] = {
        "connected": bool(bat.get("connected")),
        "auto": bool(bat.get("auto", True)),
        "reserve": max(0, min(90, _minute(bat.get("reserve"), 20))),
        "windows": wins,
    }
    return plan


# ----------------------------------------------------------------- time maths
def in_window(minute: int, start: int, end: int) -> bool:
    if end == start:
        return True
    if end > start:
        return start <= minute < end
    return minute >= start or minute < end


def _day_periods(plan: dict[str, Any], d: date) -> list[dict[str, Any]]:
    weekend = d.weekday() >= 5
    days = plan["days"]
    if plan.get("split") and weekend and days.get("weekend") is not None:
        return days["weekend"]
    return days["week"]


def segments(periods: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Cover 0..1440 with runs of (period or None). Later periods win overlaps."""
    cells: list[int | None] = [None] * 1440
    for idx, p in enumerate(periods):
        s, e = p["start"], p["end"]
        if e == s:
            rng = range(1440)
        elif e > s:
            rng = range(s, e)
        else:
            rng = list(range(s, 1440)) + list(range(0, e))
        for m in rng:
            cells[m] = idx
    out = []
    start = 0
    for m in range(1, 1441):
        if m == 1440 or cells[m] != cells[start]:
            idx = cells[start]
            out.append({"start": start, "end": m, "period": periods[idx] if idx is not None else None})
            start = m
    return out


def price_of(plan: dict[str, Any], period: dict[str, Any] | None) -> dict[str, Any]:
    if period:
        return {"label": period["label"], "imp": period["imp"], "exp": period["exp"], "standard": False}
    return {"label": "Standard", "imp": plan["imp"], "exp": plan["exp"], "standard": True}


def category(plan: dict[str, Any], imp: float) -> str:
    if imp <= 0.0005:
        return "free"
    if imp < plan["imp"] - 0.001:
        return "cheap"
    if imp > plan["imp"] + 0.001:
        return "peak"
    return "standard"


def day_schedule(plan: dict[str, Any], d: date) -> list[dict[str, Any]]:
    """Merged price blocks for one date, as plain dicts."""
    out: list[dict[str, Any]] = []
    for seg in segments(_day_periods(plan, d)):
        info = price_of(plan, seg["period"])
        block = {"start": seg["start"], "end": seg["end"], **info}
        if out and all(out[-1][k] == block[k] for k in ("label", "imp", "exp")):
            out[-1]["end"] = block["end"]
        else:
            out.append(block)
    return out


def _at(d: date, minute: int, tz) -> datetime:
    base = datetime(d.year, d.month, d.day, tzinfo=tz)
    return base + timedelta(minutes=minute)


def price_state(plan: dict[str, Any], now: datetime) -> dict[str, Any]:
    """Right-now price, when it ends, and what comes next."""
    tz = now.tzinfo
    blocks: list[tuple[datetime, datetime, dict[str, Any]]] = []
    for offset in range(-1, 9):
        d = (now + timedelta(days=offset)).date()
        for b in day_schedule(plan, d):
            blocks.append((_at(d, b["start"], tz), _at(d, b["end"], tz), b))
    blocks.sort(key=lambda x: x[0])
    merged: list[list[Any]] = []
    for s, e, b in blocks:
        key = (b["label"], b["imp"], b["exp"])
        if merged and merged[-1][1] == s and merged[-1][3] == key:
            merged[-1][1] = e
        else:
            merged.append([s, e, b, key])
    cur_i = next(i for i, (s, e, _b, _k) in enumerate(merged) if s <= now < e)
    s, e, b, _k = merged[cur_i]
    nxt = merged[cur_i + 1][2] if cur_i + 1 < len(merged) else b
    return {
        "label": b["label"],
        "imp": b["imp"],
        "exp": b["exp"],
        "standard": b["standard"],
        "category": category(plan, b["imp"]),
        "since": s,
        "until": e,
        "next": {"label": nxt["label"], "imp": nxt["imp"], "exp": nxt["exp"], "at": e},
    }


# -------------------------------------------------------------------- battery
def _import_blocks(plan: dict[str, Any]) -> list[dict[str, Any]]:
    """Day blocks merged by import price only (so Peak split in rows stays one block).

    Blocks that touch across midnight with the same price are joined too.
    """
    blocks = [dict(b) for b in day_schedule(plan, date(2024, 1, 1))]  # a Monday
    merged: list[dict[str, Any]] = []
    for b in blocks:
        if merged and abs(merged[-1]["imp"] - b["imp"]) < 0.0005:
            merged[-1]["end"] = b["end"]
        else:
            merged.append(b)
    if len(merged) > 1 and abs(merged[0]["imp"] - merged[-1]["imp"]) < 0.0005:
        merged[0]["start"] = merged[-1]["start"]  # wraps past midnight
        merged.pop()
    return merged


def suggest_windows(plan: dict[str, Any]) -> list[dict[str, Any]]:
    """Charge in the cheapest block, use the battery in the dearest block."""
    blocks = _import_blocks(plan)
    if len(blocks) < 2:
        return []

    def length(b: dict[str, Any]) -> int:
        return (b["end"] - b["start"]) % 1440 or 1440

    cheap = sorted(blocks, key=lambda b: (b["imp"], -length(b)))[0]
    dear = sorted(blocks, key=lambda b: (-b["imp"], -length(b)))[0]
    wins = [
        {"id": "auto_charge", "kind": "charge", "start": cheap["start"], "end": cheap["end"],
         "target": 100, "style": "full", "maxKw": None, "why": cheap["label"]}
    ]
    if dear is not cheap and dear["imp"] > cheap["imp"]:
        wins.append(
            {"id": "auto_use", "kind": "use", "start": dear["start"], "end": dear["end"], "why": dear["label"]}
        )
    return wins


def battery_windows(plan: dict[str, Any]) -> list[dict[str, Any]]:
    bat = plan["bat"]
    return suggest_windows(plan) if bat["auto"] else bat["windows"]


def battery_state(plan: dict[str, Any], now: datetime) -> dict[str, Any]:
    minute = now.hour * 60 + now.minute
    reserve = plan["bat"]["reserve"]
    hit = None
    for w in battery_windows(plan):
        if in_window(minute, w["start"], w["end"]):
            hit = w
    if hit is None:
        return {"action": "holding", "target": None, "reserve": reserve, "style": None, "max_kw": None, "until": None}
    end_min = hit["end"] % 1440
    until = _at(now.date(), end_min, now.tzinfo)
    if until <= now:
        until += timedelta(days=1)
    return {
        "action": "charging" if hit["kind"] == "charge" else "discharging",
        "target": hit.get("target") if hit["kind"] == "charge" else None,
        "reserve": reserve,
        "style": hit.get("style", "full") if hit["kind"] == "charge" else None,
        "max_kw": hit.get("maxKw") if hit["kind"] == "charge" else None,
        "until": until,
    }


def credit_active(plan: dict[str, Any], now: datetime) -> bool:
    b = plan["bonus"]
    return bool(b["on"]) and in_window(now.hour * 60 + now.minute, b["start"], b["end"])
