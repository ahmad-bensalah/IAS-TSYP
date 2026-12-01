"""Business clock for every user; scenario controls for the administrator only."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlmodel import Session

from .. import models as m
from ..auth import current_user, require
from ..db import get_session
from ..services import scenario

router = APIRouter(prefix="/api", tags=["scenario"])
ADMIN = Depends(require("admin"))


@router.get("/clock")
def clock(_: m.Employee = Depends(current_user)):
    return {"offset_days": m.offset_days(), "now": m.utcnow(), "today": m.today()}


@router.get("/admin/scenario", dependencies=[ADMIN])
def get_state(s: Session = Depends(get_session)):
    return scenario.state(s)


class AdvanceIn(BaseModel):
    days: int = Field(ge=1, le=30)


@router.post("/admin/scenario/advance", dependencies=[ADMIN])
def advance(body: AdvanceIn, s: Session = Depends(get_session)):
    scenario.advance(s, body.days)
    return scenario.state(s)


@router.post("/admin/scenario/events/{key}", dependencies=[ADMIN])
def event(key: str, s: Session = Depends(get_session)):
    pid = scenario.run_event(s, key)
    return {**scenario.state(s), "project_id": pid}


@router.post("/admin/scenario/reset", dependencies=[ADMIN])
def reset(s: Session = Depends(get_session)):
    out = scenario.reset(s)
    return {"reset": out}
