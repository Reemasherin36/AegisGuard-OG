"""Append-only, hash-chained audit receipts (JSON lines)."""
import json
from backend.config import settings
from backend.gateway.hashing import sha256_hex, canonical
from backend.schemas.models import AuditReceipt

GENESIS = "0" * 64


def _receipt_hash(r: dict) -> str:
    body = {k: r[k] for k in ("prev_hash", "action_hash", "decision", "reason", "timestamp")}
    return sha256_hex(canonical(body))


def read_all(path=None) -> list[dict]:
    path = path or settings.AUDIT_FILE
    if not path.exists():
        return []
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def append(action_hash: str, decision: str, reason: str, path=None) -> AuditReceipt:
    path = path or settings.AUDIT_FILE
    path.parent.mkdir(parents=True, exist_ok=True)
    entries = read_all(path)
    prev = entries[-1]["receipt_hash"] if entries else GENESIS
    r = AuditReceipt(prev_hash=prev, action_hash=action_hash, decision=decision, reason=reason)
    r.receipt_hash = _receipt_hash(r.model_dump())
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(r.model_dump()) + "\n")
    return r


def verify_chain(entries: list[dict]) -> tuple[bool, int | None]:
    """Return (ok, index_of_first_broken_entry)."""
    prev = GENESIS
    for i, e in enumerate(entries):
        if e["prev_hash"] != prev or _receipt_hash(e) != e["receipt_hash"]:
            return False, i
        prev = e["receipt_hash"]
    return True, None


def tamper_test(path=None) -> dict:
    """Edit a COPY of the log in memory and show that the chain breaks."""
    entries = read_all(path)
    if len(entries) < 2:
        return {"ok": False, "message": "Need at least 2 entries to run the tamper test."}
    idx = len(entries) // 2
    tampered = [dict(e) for e in entries]
    tampered[idx]["decision"] = "ALLOW" if tampered[idx]["decision"] == "DENY" else "DENY"
    ok, broken = verify_chain(tampered)
    return {"ok": True, "tampered_index": idx, "chain_valid_after_edit": ok, "first_broken_index": broken}


if __name__ == "__main__":
    import tempfile, pathlib
    p = pathlib.Path(tempfile.mkdtemp()) / "a.jsonl"
    for i in range(4):
        append(f"h{i}", "DENY" if i % 2 else "ALLOW", "test", p)
    print(verify_chain(read_all(p)), tamper_test(p))
