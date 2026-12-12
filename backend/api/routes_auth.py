import re, time
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from backend.api import security as sec
from backend.db.database import conn
from backend.gateway import audit_log
from backend.gateway.hashing import sha256_hex

router = APIRouter()
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class Signup(BaseModel):
    email: str = Field(max_length=120)
    display_name: str = Field(min_length=1, max_length=60)
    password: str = Field(min_length=10, max_length=128)


class Login(BaseModel):
    email: str
    password: str


class Profile(BaseModel):
    display_name: str = Field(min_length=1, max_length=60)
    email: str = Field(max_length=120)


class ChangePw(BaseModel):
    current_password: str
    new_password: str = Field(min_length=10, max_length=128)


class Delete(BaseModel):
    password: str


def _log(event: str, who: str) -> None:  # never log passwords or tokens
    audit_log.append(sha256_hex(f"{event}:{who}:{time.time()}"), "INFO", f"{event} ({who})")


@router.post("/auth/signup")
def signup(b: Signup, request: Request):
    sec.rate_limit(request, "signup", 5)
    if not EMAIL.match(b.email):
        raise HTTPException(422, "Enter a valid email address")
    try:
        with conn() as c:
            c.execute("INSERT INTO users(email,display_name,password_hash) VALUES (?,?,?)",
                      (b.email.lower(), b.display_name, sec.hash_password(b.password)))
    except Exception:  # noqa: BLE001
        raise HTTPException(409, "Could not create the account")
    _log("signup", b.email.lower())
    return {"message": "Account created. An administrator must approve it before you can sign in."}


@router.post("/auth/login")
def login(b: Login, request: Request, response: Response):
    sec.rate_limit(request, "login", 20)
    generic = HTTPException(401, "Incorrect email or password")
    with conn() as c:
        u = c.execute("SELECT * FROM users WHERE email=?", (b.email.lower(),)).fetchone()
        if not u:
            raise generic
        if u["locked_until"] > time.time():
            raise HTTPException(429, "Too many failed attempts. Try again in a few minutes.")
        if not sec.check_password(b.password, u["password_hash"]):
            fails = u["failed_attempts"] + 1
            lock = time.time() + 300 if fails >= 5 else 0
            c.execute("UPDATE users SET failed_attempts=?, locked_until=? WHERE id=?", (0 if lock else fails, lock, u["id"]))
            c.commit()  # persist the counter before raising (the with-block rolls back on exceptions)
            raise generic
        if u["status"] != "active":
            raise HTTPException(403, "Your account is waiting for administrator approval")
        c.execute("UPDATE users SET failed_attempts=0, locked_until=0 WHERE id=?", (u["id"],))
    sec.set_session(response, u["id"])
    _log("login", u["email"])
    return sec.public(dict(u))


@router.post("/auth/logout")
def logout(response: Response):
    response.delete_cookie(sec.COOKIE)
    return {"ok": True}


@router.get("/auth/me")
def me(user: dict = Depends(sec.current_user)):
    return sec.public(user)


@router.patch("/account")
def update_profile(b: Profile, user: dict = Depends(sec.current_user)):
    if not EMAIL.match(b.email):
        raise HTTPException(422, "Enter a valid email address")
    try:
        with conn() as c:
            c.execute("UPDATE users SET display_name=?, email=? WHERE id=?", (b.display_name, b.email.lower(), user["id"]))
    except Exception:  # noqa: BLE001
        raise HTTPException(409, "That email cannot be used")
    _log("profile_update", b.email.lower())
    return {"ok": True}


@router.post("/account/password")
def change_pw(b: ChangePw, user: dict = Depends(sec.current_user)):
    if not sec.check_password(b.current_password, user["password_hash"]):
        raise HTTPException(401, "Current password is incorrect")
    with conn() as c:
        c.execute("UPDATE users SET password_hash=? WHERE id=?", (sec.hash_password(b.new_password), user["id"]))
    _log("password_change", user["email"])
    return {"ok": True}


@router.delete("/account")
def delete_account(b: Delete, response: Response, user: dict = Depends(sec.current_user)):
    if not sec.check_password(b.password, user["password_hash"]):
        raise HTTPException(401, "Password is incorrect")
    with conn() as c:
        c.execute("DELETE FROM users WHERE id=?", (user["id"],))
    response.delete_cookie(sec.COOKIE)
    _log("account_delete", user["email"])
    return {"ok": True}


# ---- admin ----
class AdminPatch(BaseModel):
    role: str | None = None
    status: str | None = None
    new_password: str | None = Field(default=None, min_length=10, max_length=128)


@router.get("/admin/users")
def list_users(_: dict = Depends(sec.require_admin)):
    with conn() as c:
        return [sec.public(dict(r)) for r in c.execute("SELECT * FROM users ORDER BY id")]


@router.patch("/admin/users/{uid}")
def patch_user(uid: int, b: AdminPatch, admin: dict = Depends(sec.require_admin)):
    if b.role not in (None, "admin", "engineer") or b.status not in (None, "active", "pending", "deactivated"):
        raise HTTPException(422, "Invalid value")
    if uid == admin["id"] and (b.status == "deactivated" or b.role == "engineer"):
        raise HTTPException(400, "You cannot demote or deactivate yourself")
    with conn() as c:
        if b.role: c.execute("UPDATE users SET role=? WHERE id=?", (b.role, uid))
        if b.status: c.execute("UPDATE users SET status=? WHERE id=?", (b.status, uid))
        if b.new_password: c.execute("UPDATE users SET password_hash=? WHERE id=?", (sec.hash_password(b.new_password), uid))
    _log("admin_user_change", f"user {uid} by {admin['email']}")
    return {"ok": True}
