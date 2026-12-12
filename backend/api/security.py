"""Password hashing (bcrypt), JWT in an httpOnly cookie, lockout, rate limiting, current-user deps."""
import time
from collections import defaultdict, deque
import bcrypt, jwt
from fastapi import Depends, HTTPException, Request, Response
from backend.config import settings
from backend.db.database import conn

COOKIE = "ag_session"
_hits: dict[str, deque] = defaultdict(deque)


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def check_password(pw: str, hashed: str) -> bool:
    return bcrypt.checkpw(pw.encode(), hashed.encode())


def rate_limit(request: Request, key: str, limit: int, window: int = 60) -> None:
    k = f"{key}:{request.client.host if request.client else 'x'}"
    q, now = _hits[k], time.time()
    while q and q[0] < now - window:
        q.popleft()
    if len(q) >= limit:
        raise HTTPException(429, "Too many requests. Please wait a moment and try again.")
    q.append(now)


def set_session(resp: Response, user_id: int) -> None:
    token = jwt.encode({"sub": str(user_id), "exp": int(time.time()) + 8 * 3600}, settings.JWT_SECRET, "HS256")
    resp.set_cookie(COOKIE, token, httponly=True, samesite="lax", secure=settings.COOKIE_SECURE, max_age=8 * 3600)


def current_user(request: Request) -> dict:
    token = request.cookies.get(COOKIE)
    if not token:
        raise HTTPException(401, "Not signed in")
    try:
        uid = int(jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])["sub"])
    except Exception:  # noqa: BLE001
        raise HTTPException(401, "Session expired")
    with conn() as c:
        row = c.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
    if not row or row["status"] != "active":
        raise HTTPException(401, "Account not active")
    return dict(row)


def require_admin(user: dict = Depends(current_user)) -> dict:
    if user["role"] != "admin":
        raise HTTPException(403, "Administrator access required")
    return user


def public(u: dict) -> dict:
    return {k: u[k] for k in ("id", "email", "display_name", "role", "status")}
