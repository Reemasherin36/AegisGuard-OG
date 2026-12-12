"""YAML policies checked by a small function. No Cedar."""
import yaml
from backend.config import settings

REGISTRY = {"read_config", "verify_config", "push_config", "rollback"}


def load_policies() -> list[dict]:
    with open(settings.POLICY_DIR / "policies.yaml", encoding="utf-8") as f:
        return yaml.safe_load(f)


def evaluate(tool: str, args: dict, policies: list[dict] | None = None) -> tuple[bool, str, str | None]:
    """Return (allowed, reason, policy_id). Fail closed."""
    policies = policies if policies is not None else load_policies()
    for p in policies:
        if p.get("registry_only") and tool not in REGISTRY:
            return False, f"tool '{tool}' is not in the registry", p["id"]
    for p in policies:
        tools = p.get("tool")
        tools = [tools] if isinstance(tools, str) else (tools or [])
        if tool not in tools:
            continue
        scope = p.get("device_scope")
        if scope is not None and args.get("device") not in scope:
            return False, f"device '{args.get('device')}' is outside the allowed scope", p["id"]
        bad = (p.get("deny_if") or {}).get("contains_any", [])
        text = (args.get("config_text") or "").lower()
        for needle in bad:
            if needle.lower() in text:
                return False, f"config contains forbidden pattern '{needle}'", p["id"]
    return True, "no policy denied this action", None


if __name__ == "__main__":
    print(evaluate("push_config", {"device": "as2dept1", "config_text": "permit ip any any"}))
    print(evaluate("delete_all", {}))
    print(evaluate("read_config", {"device": "as2dept1"}))
