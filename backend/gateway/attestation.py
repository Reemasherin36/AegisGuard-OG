"""HMAC-SHA256(secret, config_hash|passed|timestamp). Only the verifier can sign."""
import hashlib, hmac
from backend.config import settings


def _msg(config_hash: str, passed: bool, timestamp: str) -> bytes:
    return f"{config_hash}|{passed}|{timestamp}".encode()


def sign(config_hash: str, passed: bool, timestamp: str) -> str:
    return hmac.new(settings.HMAC_SECRET.encode(), _msg(config_hash, passed, timestamp),
                    hashlib.sha256).hexdigest()


def verify(att: dict, current_config_hash: str) -> tuple[bool, str]:
    try:
        if att["config_hash"] != current_config_hash:
            return False, "attestation hash does not match config being pushed"
        if att.get("passed") is not True:
            return False, "verification did not pass"
        expected = sign(att["config_hash"], True, att["timestamp"])
        if not hmac.compare_digest(expected, att.get("signature") or ""):
            return False, "invalid attestation signature"
    except (KeyError, TypeError):
        return False, "missing or malformed attestation"
    return True, "attestation valid"


if __name__ == "__main__":
    s = sign("abc", True, "t")
    print(verify({"config_hash": "abc", "passed": True, "timestamp": "t", "signature": s}, "abc"))
    print(verify({"config_hash": "abc", "passed": True, "timestamp": "t", "signature": "bad"}, "abc"))
