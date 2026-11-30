"""Demo sign-in: pick a seeded user. Rate limited (simple in-memory window)."""
import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from ..auth import create_token, current_user
from ..db import get_session
from ..models import Employee
from ..passwords import verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])
_hits: dict[str, deque] = defaultdict(deque)
LIMIT, WINDOW = 20, 60  # 20 logins per minute per client IP


def rate_limit(request: Request):
    ip = request.client.host if request.client else "?"
    q, now = _hits[ip], time.monotonic()
    while q and now - q[0] > WINDOW:
        q.popleft()
    if len(q) >= LIMIT:
        raise HTTPException(429, "Too many sign-in attempts. Wait a minute and try again.")
    q.append(now)


class LoginIn(BaseModel):
    employee_id: str = Field(pattern=r"^E\d{2}$")
    password: str = Field(min_length=1, max_length=128)


def public(e: Employee) -> dict:
    return {"employee_id": e.employee_id, "name": e.name, "role": e.role, "app_role": e.app_role,
            "is_driver": e.is_driver, "electrician_certified": e.electrician_certified,
            "gps_consent": e.gps_consent_at is not None}


@router.get("/users")
def demo_users(s: Session = Depends(get_session)):
    """Seeded users for the demo picker (simulated people)."""
    return [public(e) for e in s.exec(select(Employee).where(Employee.status == "active")).all()]


@router.post("/login", dependencies=[Depends(rate_limit)])
def login(body: LoginIn, s: Session = Depends(get_session)):
    e = s.get(Employee, body.employee_id)
    # Same message whether the ID or the password is wrong (no account probing).
    if not e or e.status != "active" or not verify_password(body.password, e.password_hash):
        raise HTTPException(401, "Wrong employee ID or password.")
    return {"token": create_token(e), "user": public(e)}


@router.get("/me")
def me(user: Employee = Depends(current_user)):
    return public(user)
