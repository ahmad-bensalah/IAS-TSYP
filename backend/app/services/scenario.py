"""Scenario page (administrator only): business date, reset to the starting state, and the client events of
the regional scenario. Each event runs the real flows (request, study, sizing, technical approval, signed
quotation, STEG file, expected payment) and can run only once; staff then act in their own screens
(finance validates, the PM decides), which is where the engines react.
"""
import json
import sys
from datetime import timedelta
from types import SimpleNamespace

from sqlmodel import Session, select

from .. import models as m
from ..config import ROOT
from ..db import engine
from ..state_machine import TransitionError
from . import requests_flow as flow
from .admin_file import mark
from .bus import publish

EVENTS = {
    "p5": {"title": "Ahmed Trabelsi (Sousse) signs his quotation and pays 30%", "name": "Ahmed Trabelsi", "phone": "+216 52 410 233",
           "address": "Rue Ibn Khaldoun, Sousse", "lat": 35.8300, "lon": 10.5950, "phase": "single", "pct": 30, "financing": "cash",
           "months": [330, 300, 290, 310, 380, 520, 650, 700, 560, 390, 320, 340], "roof": (11, 9), "code": "SSE5T8R2AT",
           "next": "Finance validates the 30% payment: the project stays blocked (below 50%)."},
    "p6": {"title": "Mohamed Ben Salem (Sidi Bouzid) signs and pays 100% by bank loan", "name": "Mohamed Ben Salem", "phone": "+216 98 715 064",
           "address": "Cité Ennour, Sidi Bouzid", "lat": 35.0382, "lon": 9.4849, "phase": "single", "pct": 100, "financing": "bank",
           "months": [420, 390, 370, 400, 480, 640, 790, 830, 660, 470, 410, 430], "roof": (12, 10), "code": "SBZ6M3B9SL",
           "next": "Finance validates the payment: the PM is told the project is ready for planning; the PM proposes a date."},
    "p7": {"title": "Sami Gharbi (Sayada, Monastir) signs and pays 100%", "name": "Sami Gharbi", "phone": "+216 23 604 918",
           "address": "Avenue de la Plage, Sayada", "lat": 35.6680, "lon": 10.8920, "phase": "single", "pct": 100, "financing": "cash",
           "months": [360, 330, 320, 340, 410, 560, 700, 750, 590, 420, 350, 370], "roof": (10, 9), "code": "SYD7S4G1RA",
           "next": "Finance validates the payment: the engine proposes a regional group with the Sousse project; the PM approves it."},
}


def state(s: Session) -> dict:
    done = {k: s.exec(select(m.InstallRequest).where(m.InstallRequest.name == e["name"])).first() for k, e in EVENTS.items()}
    return {"offset_days": m.offset_days(), "business_date": m.today(),
            "events": [{"key": k, "title": e["title"], "next": e["next"], "done": bool(done[k]),
                        "project_id": done[k].project_id if done[k] else None, "tracking_code": done[k].tracking_code if done[k] else None}
                       for k, e in EVENTS.items()]}


def set_offset(s: Session, days: int):
    row = s.get(m.BusinessClock, 1) or m.BusinessClock(id=1)
    row.offset_days = days
    s.add(row)
    m.set_offset_days(days)


def load_offset(s: Session):
    row = s.get(m.BusinessClock, 1)
    m.set_offset_days(row.offset_days if row else 0)


def advance(s: Session, days: int):
    set_offset(s, m.offset_days() + days)
    s.commit()
    publish("clock", {"offset_days": m.offset_days()})


def run_event(s: Session, key: str) -> str:
    e = EVENTS.get(key)
    if not e:
        raise TransitionError("Unknown event.", status=404)
    if s.exec(select(m.InstallRequest).where(m.InstallRequest.name == e["name"])).first():
        raise TransitionError("This event already ran.")
    pm, eng, mgr = s.get(m.Employee, "E01"), s.get(m.Employee, "E16"), s.get(m.Employee, "E18")
    r = flow.create(s, e["name"], e["phone"], e["address"], e["lat"], e["lon"])
    r.tracking_code = e["code"]
    flow.accept(s, r, pm, None, None)  # far from Sfax: the online assistant collects the information
    info = {"consumption": {"monthly_kwh": e["months"], "increase_pct": 5},
            "property": {"address": e["address"], "roof_type": "concrete", "length_m": e["roof"][0], "width_m": e["roof"][1],
                         "age_years": 9, "condition": "good", "shading": "none"},
            "electrical": {"phase": e["phase"], "main_breaker_a": 32}, "preferences": {"system": "grid", "inverter_location": "garage wall"},
            "documents": {"ownership": True, "cin": True, "steg": True}}
    flow.complete_info(s, r, info, "chatbot")
    flow.approve(s, r, mgr)
    p = flow.accept_quote(s, r, e["financing"], e["name"])
    for x in s.exec(select(m.Payment).where(m.Payment.project_id == p.project_id)).all():  # the scenario's payment
        s.delete(x)
    s.flush()
    from .finance import record
    record(s, p, "client", round(p.contract_value_tnd * e["pct"] / 100, 1), "bank_loan" if e["financing"] == "bank" else "deposit",
           "bank_loan" if e["financing"] == "bank" else "transfer", f"{e['code']}-PAY", "received, to validate")
    sysu = SimpleNamespace(employee_id="E01")
    for step in ("submitted", "steg_approved"):  # the STEG file was handled while the client was deciding
        mark(s, p, step, sysu, "STEG file" if step == "submitted" else "")
    s.commit()
    return p.project_id


def reset(s: Session) -> dict:
    """Back to the starting state: base data, history, the four starting situations, date offset 0."""
    sys.path.insert(0, str(ROOT / "scripts"))
    import seed_history
    from ..seed import import_base, reset_db
    s.close()
    reset_db(engine)
    with Session(engine) as s2:
        import_base(s2)
        out = seed_history.run(s2)
        set_offset(s2, 0)
        s2.commit()
    publish("clock", {"offset_days": 0, "reset": True})
    return out
