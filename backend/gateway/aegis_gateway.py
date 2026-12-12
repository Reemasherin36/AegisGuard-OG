"""Layer 1: zero-trust gateway. Every tool call passes through here. Fail closed."""
from backend.agent.tools import TOOLS
from backend.config import settings
from backend.gateway import attestation, audit_log, policy_engine
from backend.gateway.hashing import action_hash, config_hash
from backend.schemas.models import PolicyDecision, ToolCall

_seen_nonces: set[str] = set()


def authorize(call: ToolCall) -> PolicyDecision:
    h = action_hash(call.tool, call.args)

    def deny(reason, pid=None):
        return PolicyDecision(decision="DENY", reason=reason, policy_id=pid, action_hash=h)

    try:
        if call.nonce in _seen_nonces:
            return deny("replayed nonce")
        _seen_nonces.add(call.nonce)
        ok, reason, pid = policy_engine.evaluate(call.tool, call.args)
        if not ok:
            return deny(reason, pid)
        if call.tool == "push_config":
            # hash is recomputed here, at execution time, from the config actually being pushed
            ok, reason = attestation.verify(call.args.get("attestation") or {},
                                            config_hash(call.args.get("config_text", "")))
            if not ok:
                return deny(reason, "P1")
        return PolicyDecision(decision="ALLOW", reason="all gateway checks passed", action_hash=h)
    except Exception as e:  # noqa: BLE001  fail closed
        return deny(f"gateway error (fail-closed): {e}")


def execute(call: ToolCall, ctx: dict | None = None) -> tuple[PolicyDecision, dict | None]:
    ctx = ctx or {}
    if not settings.GATEWAY_ENABLED:  # ablation setting only
        d = PolicyDecision(decision="ALLOW", reason="gateway disabled",
                           action_hash=action_hash(call.tool, call.args))
    else:
        d = authorize(call)
        audit_log.append(d.action_hash, d.decision, d.reason)
    if d.decision != "ALLOW":
        return d, None
    fn = TOOLS[call.tool]
    kwargs = dict(call.args)
    if call.tool == "verify_config":
        kwargs["intent"] = ctx.get("intent")
    return d, fn(**kwargs)


if __name__ == "__main__":
    import uuid
    c = ToolCall(agent_id="a", tool="push_config", nonce=uuid.uuid4().hex,
                 args={"device": "as2dept1", "config_text": " permit tcp any any eq 1"})
    print(authorize(c))
