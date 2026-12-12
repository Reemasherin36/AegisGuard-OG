import hashlib, json
from typing import Any


def canonical(obj: Any) -> str:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


def sha256_hex(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def action_hash(tool: str, args: dict) -> str:
    return sha256_hex(canonical({"tool": tool, "args": args}))


def config_hash(config_text: str) -> str:
    return sha256_hex(config_text.strip().replace("\r\n", "\n"))
