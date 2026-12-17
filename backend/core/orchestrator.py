"""Runs IntentGuard pipeline steps, then lets the agent PROPOSE calls through the gateway.
Yields TraceEvents (streamed to the UI over SSE)."""
import uuid
from typing import Iterator
from backend.agent import llm_agent
from backend.config import settings
from backend.gateway import aegis_gateway
from backend.intentguard import config_generator, intent_parser, rag, repair_loop
from backend.ml import intent_classifier, risk_scorer
from backend.schemas.models import Intent, ToolCall, TraceEvent

PENDING: dict[str, dict] = {}


def _ev(step, status, **payload) -> TraceEvent:
    return TraceEvent(step=step, status=status, payload=payload)


def _agent_outcome(gen: Iterator[TraceEvent], run_id: str, done: str) -> Iterator[TraceEvent]:
    """Pass events through; finish with 'blocked_by_gateway' if the gateway denied anything, else `done`."""
    blocked = False
    for ev in gen:
        yield ev
        if ev.step == "gateway" and ev.payload.get("decision") == "DENY":
            blocked = True
    yield _ev("outcome", "fail", result="blocked_by_gateway", run_id=run_id) if blocked else _ev("outcome", "ok", result=done, run_id=run_id)


def _agent_phase(intent: Intent, cfg: str, att: dict | None, mode: str) -> Iterator[TraceEvent]:
    for call in llm_agent.propose(intent, cfg, mode):
        if call.tool == "push_config":
            if mode == "skip_verify":
                att = None
            elif mode == "spoofed":
                att = {**(att or {}), "signature": "forged"}
            call.args["attestation"] = att
        yield _ev("agent_proposal", "info", tool=call.tool, device=call.args.get("device"))
        d, out = aegis_gateway.execute(call, {"intent": intent})
        extra = {"pushed_config": call.args.get("config_text"), "device": call.args.get("device")} \
            if call.tool == "push_config" else {}
        yield _ev("gateway", "ok" if d.decision == "ALLOW" else "fail",
                  tool=call.tool, decision=d.decision, reason=d.reason, policy_id=d.policy_id,
                  action_hash=d.action_hash, **extra)


def _run(text: str, agent_mode: str = "normal", inject_mistake: bool = False) -> Iterator[TraceEvent]:
    run_id = uuid.uuid4().hex[:10]
    yield _ev("run", "start", run_id=run_id, text=text)
    yield _ev("status", "info", message="Reading your request…")
    c = intent_classifier.classify(text)
    yield _ev("classifier", "ok" if c.in_scope else "fail", **c.model_dump())
    if not c.in_scope:
        yield _ev("outcome", "fail", result="rejected_out_of_scope", run_id=run_id)
        return
    yield _ev("status", "info", message="Understanding the intent…")
    try:
        intent = intent_parser.parse(text)
    except Exception as e:  # noqa: BLE001
        yield _ev("intent", "fail", error=str(e))
        yield _ev("outcome", "fail", result="escalate_to_human", run_id=run_id)
        return
    yield _ev("intent", "ok", **intent.model_dump())
    yield _ev("status", "info", message="Retrieving reference rules…")
    ctx = rag.retrieve(text)
    yield _ev("rag", "ok", snippets=ctx)

    cfg, att = "", None
    if settings.VERIFY_ENABLED:
        final = None
        for ev in repair_loop.run(intent, ctx, inject_mistake):
            yield ev
            if ev.step == "verification":
                final = ev
        if final is None or not final.payload["passed"]:
            yield _ev("outcome", "fail", result="escalate_to_human", run_id=run_id)
            return
        cfg = final.payload["config"]
        att = {"config_hash": final.payload["config_hash"], "passed": True,
               "timestamp": final.payload["timestamp"], "signature": final.payload["signature"]}
    else:
        cfg = config_generator.generate(intent, ctx, inject_mistake=inject_mistake)
        yield _ev("verification", "info", skipped=True, config=cfg)

    yield _ev("status", "info", message="Scoring the risk of this change…")
    from backend.topology import store
    risk = risk_scorer.score_change(store.read(intent.target_device), cfg)
    yield _ev("risk", "ok" if risk.level != "high" else "fail", **risk.model_dump())
    if risk.level == "high":
        PENDING[run_id] = {"intent": intent, "cfg": cfg, "att": att, "mode": agent_mode}
        yield _ev("approval", "info", run_id=run_id, message="High-risk change: admin approval required")
        yield _ev("outcome", "info", result="pending_approval", run_id=run_id)
        return
    yield _ev("status", "info", message="The gateway is reviewing the agent's tool calls…")
    yield from _agent_outcome(_agent_phase(intent, cfg, att, agent_mode), run_id, "completed")


def _approve(run_id: str, approved: bool) -> Iterator[TraceEvent]:
    job = PENDING.pop(run_id, None)
    if job is None:
        yield _ev("outcome", "fail", result="unknown_run", run_id=run_id)
        return
    if not approved:
        yield _ev("outcome", "fail", result="rejected_by_admin", run_id=run_id)
        return
    yield from _agent_outcome(_agent_phase(job["intent"], job["cfg"], job["att"], job["mode"]), run_id, "completed_after_approval")


def _safely(gen: Iterator[TraceEvent]) -> Iterator[TraceEvent]:
    """Never let an exception (e.g. a Gemini timeout) kill the stream: report it and escalate to a human."""
    try:
        yield from gen
    except Exception as e:  # noqa: BLE001
        yield _ev("system", "fail", error=f"{type(e).__name__}: {str(e)[:300]}")
        yield _ev("outcome", "fail", result="escalate_to_human", run_id="-")


def run(text: str, agent_mode: str = "normal", inject_mistake: bool = False) -> Iterator[TraceEvent]:
    return _safely(_run(text, agent_mode, inject_mistake))


def approve(run_id: str, approved: bool) -> Iterator[TraceEvent]:
    return _safely(_approve(run_id, approved))


if __name__ == "__main__":
    for e in run("Allow the Interns VLAN to reach the file server on port 445 only"):
        print(e.step, e.status, {k: v for k, v in e.payload.items() if k in ("decision", "result", "reason")})
