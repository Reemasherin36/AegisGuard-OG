import re, uuid
from backend.config import settings
from pydantic import BaseModel, field_validator
from backend.config.llm_client import generate_json
from backend.intentguard.acl import resolve
from backend.schemas.models import Intent
from backend.topology import store

DEFAULT_DEVICE = "as2dept1"
SYSTEM = ("Convert the network request into JSON with exactly these keys: "
          "source (network or VLAN name as written, e.g. 'Interns VLAN'), destination (e.g. 'file server'), "
          "port (integer 1-65535), protocol ('tcp' or 'udp', default 'tcp'), action ('allow' or 'deny'), "
          "target_device (one of as2dept1, as2dist1, as2core1; use as2dept1 if the request names no device). "
          "Never return null for any key. JSON only.")


class _Parsed(BaseModel):
    source: str
    destination: str
    port: int
    protocol: str = "tcp"
    action: str
    target_device: str = DEFAULT_DEVICE

    @field_validator("protocol", mode="before")
    @classmethod
    def _proto(cls, v):
        return str(v).lower() if v else "tcp"

    @field_validator("action", mode="before")
    @classmethod
    def _action(cls, v):
        return "deny" if str(v).lower() in ("deny", "block", "reject", "drop") else "allow"

    @field_validator("target_device", mode="before")
    @classmethod
    def _dev(cls, v):
        return str(v).lower().strip() if v else DEFAULT_DEVICE


def _mock(text: str) -> dict:
    action = "deny" if re.search(r"\b(deny|block|reject)\b", text, re.I) else "allow"
    port = re.search(r"port\s*(\d{1,5})", text, re.I)
    m = re.search(r"\b(?:allow|permit|deny|block)\s+(.+?)\s+(?:to reach|to access|to|from reaching)\s+(.+?)(?:\s+on\b|\s+port\b|\s+only\b|$)", text, re.I)
    dev = re.search(r"\b(as\d[a-z]+\d)\b", text, re.I)
    return {"source": m.group(1) if m else "", "destination": m.group(2) if m else "",
            "port": int(port.group(1)) if port else 0,
            "protocol": "udp" if "udp" in text.lower() else "tcp", "action": action,
            "target_device": (dev.group(1).lower() if dev else "as2dept1")}


def _build(p: _Parsed, text: str) -> Intent:
    if resolve(p.source) is None or resolve(p.destination) is None:
        raise ValueError(f"Could not resolve '{p.source}' or '{p.destination}' to known networks")
    if p.target_device not in store.devices():
        raise ValueError(f"Unknown device '{p.target_device}'")
    return Intent(intent_id=uuid.uuid4().hex[:8], raw_text=text, source=p.source, destination=p.destination,
                  port=p.port, protocol=p.protocol, action=p.action, target_device=p.target_device)


def parse(text: str) -> Intent:
    if settings.PARSER_MODE == "hybrid" or settings.LLM_PROVIDER == "mock":
        try:   # fast path: no LLM call at all when the request is plainly worded
            return _build(_Parsed.model_validate(_mock(text)), text)
        except Exception:  # noqa: BLE001
            if settings.LLM_PROVIDER == "mock":
                raise
    p = generate_json("parse_intent", SYSTEM, text, _Parsed, mock=lambda: _mock(text))
    return _build(p, text)


if __name__ == "__main__":
    print(parse("Allow the Interns VLAN to reach the file server on port 445 only"))
