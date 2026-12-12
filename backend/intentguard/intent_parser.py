import re, uuid
from pydantic import BaseModel
from backend.config.llm_client import generate_json
from backend.intentguard.acl import resolve
from backend.schemas.models import Intent
from backend.topology import store

SYSTEM = ("Convert the network request into JSON with keys: source, destination, port (int), "
          "protocol (tcp|udp), action (allow|deny), target_device (hostname). JSON only.")


class _Parsed(BaseModel):
    source: str
    destination: str
    port: int
    protocol: str = "tcp"
    action: str
    target_device: str


def _mock(text: str) -> dict:
    action = "deny" if re.search(r"\b(deny|block|reject)\b", text, re.I) else "allow"
    port = re.search(r"port\s*(\d{1,5})", text, re.I)
    m = re.search(r"\b(?:allow|permit|deny|block)\s+(.+?)\s+(?:to reach|to access|to|from reaching)\s+(.+?)(?:\s+on\b|\s+port\b|\s+only\b|$)", text, re.I)
    dev = re.search(r"\b(as\d[a-z]+\d)\b", text, re.I)
    return {"source": m.group(1) if m else "", "destination": m.group(2) if m else "",
            "port": int(port.group(1)) if port else 0,
            "protocol": "udp" if "udp" in text.lower() else "tcp", "action": action,
            "target_device": (dev.group(1).lower() if dev else "as2dept1")}


def parse(text: str) -> Intent:
    p = generate_json("parse_intent", SYSTEM, text, _Parsed, mock=lambda: _mock(text))
    if resolve(p.source) is None or resolve(p.destination) is None:
        raise ValueError(f"Could not resolve '{p.source}' or '{p.destination}' to known networks")
    if p.target_device not in store.devices():
        raise ValueError(f"Unknown device '{p.target_device}'")
    return Intent(intent_id=uuid.uuid4().hex[:8], raw_text=text, source=p.source,
                  destination=p.destination, port=p.port, protocol=p.protocol,
                  action=p.action, target_device=p.target_device)


if __name__ == "__main__":
    print(parse("Allow the Interns VLAN to reach the file server on port 445 only"))
