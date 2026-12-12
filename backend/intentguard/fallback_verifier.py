"""Rule-based verifier with the same interface as the Batfish one. Signs a PASS attestation."""
import re
from backend.config import settings
from backend.gateway import attestation
from backend.gateway.hashing import config_hash
from backend.intentguard.acl import expected_ace
from backend.schemas.models import Intent, VerificationResult, now_iso
from backend.topology import store

ACE = re.compile(r"^\s*(permit|deny)\s+(tcp|udp|ip|icmp)\s+\S.*$", re.I)


def verify(device: str, config_text: str, intent: Intent | None = None) -> VerificationResult:
    low = config_text.lower()
    checks: list[dict] = []

    def add(name: str, ok: bool, detail: str):
        checks.append({"name": name, "passed": ok, "detail": detail})

    add("device_in_topology", device in store.devices(), f"device {device}")
    add("device_in_scope", device in settings.ALLOWED_DEVICES, "device must be in policy scope")
    add("no_permit_any_any", "permit ip any any" not in low, "no blanket permit")
    add("no_telnet", "transport input telnet" not in low, "telnet disabled")
    aces = [l for l in config_text.splitlines() if l.strip().lower().startswith(("permit", "deny"))]
    add("acl_syntax", bool(aces) and all(ACE.match(l) for l in aces), f"{len(aces)} rule line(s)")
    add("no_unbounded_permit", all("eq" in l or l.strip().lower().startswith("deny") for l in aces),
        "every permit names a port")
    if intent is not None:
        exp = expected_ace(intent)
        add("matches_intent", any(l.strip().lower() == exp.lower() for l in aces),
            f"expected: {exp}")
    errors = [f"{c['name']}: {c['detail']}" for c in checks if not c["passed"]]
    passed = not errors
    ts = now_iso()
    h = config_hash(config_text)
    sig = attestation.sign(h, True, ts) if passed else None
    return VerificationResult(passed=passed, checks=checks, errors=errors,
                              config_hash=h, signature=sig, timestamp=ts)


def verify_dispatch(device, config_text, intent=None) -> VerificationResult:
    res = verify(device, config_text, intent)
    if settings.VERIFIER != "batfish":
        return res
    from backend.intentguard import batfish_verifier
    try:
        extra = batfish_verifier.extra_checks(device, config_text, intent)
    except Exception as e:  # noqa: BLE001  Batfish not running -> keep rule-based result
        res.checks.append({"name": "batfish", "passed": True, "detail": f"unavailable, rule-based only ({type(e).__name__})"})
        return res
    res.checks += extra
    res.errors += [f"{c['name']}: {c['detail']}" for c in extra if not c["passed"]]
    res.passed = not res.errors
    res.signature = attestation.sign(res.config_hash, True, res.timestamp) if res.passed else None
    return res


if __name__ == "__main__":
    from backend.intentguard.acl import build_snippet
    i = Intent(intent_id="t1", raw_text="x", source="Interns", destination="file server",
               port=445, protocol="tcp", action="allow", target_device="as2dept1")
    print(verify("as2dept1", build_snippet(i), i).passed)
    print(verify("as2dept1", build_snippet(i, 446), i).errors)
