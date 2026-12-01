"""Sign-in with work email and password. Rate limited (simple in-memory window)."""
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
LIMIT, WINDOW = 10, 60  # 10 failed sign-ins per minute per client IP (password guessing)


def _ip(request: Request) -> str:
    return request.client.host if request.client else "?"


def rate_limit(request: Request):
    q, now = _hits[_ip(request)], time.monotonic()
    while q and now - q[0] > WINDOW:
        q.popleft()
    if len(q) >= LIMIT:
        raise HTTPException(429, "Too many failed sign-ins. Wait a minute and try again.")


class LoginIn(BaseModel):
    email: str = Field(min_length=5, max_length=120, pattern=r"^[^@\s]+@[^@\s]+$")
    password: str = Field(min_length=1, max_length=128)


def public(e: Employee) -> dict:
    return {"employee_id": e.employee_id, "name": e.name, "role": e.role, "app_role": e.app_role, "email": e.email,
            "is_driver": e.is_driver, "electrician_certified": e.electrician_certified,
            "gps_consent": e.gps_consent_at is not None}


@router.post("/login", dependencies=[Depends(rate_limit)])
def login(body: LoginIn, request: Request, s: Session = Depends(get_session)):
    e = s.exec(select(Employee).where(Employee.email == body.email.strip().lower())).first()
    # Same message whether the email or the password is wrong (no account probing).
    if not e or e.status != "active" or not verify_password(body.password, e.password_hash):
        _hits[_ip(request)].append(time.monotonic())
        raise HTTPException(401, "Wrong email or password.")
    return {"token": create_token(e), "user": public(e)}


@router.get("/me")
def me(user: Employee = Depends(current_user)):
    return public(user)
