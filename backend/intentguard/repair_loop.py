from typing import Iterator
from backend.config import settings
from backend.intentguard import config_generator
from backend.intentguard.fallback_verifier import verify_dispatch
from backend.schemas.models import Intent, TraceEvent


def _who() -> str:
    return "Gemini" if settings.LLM_PROVIDER == "gemini" else "The offline model"


def run(intent: Intent, context: list[str], inject_mistake: bool = False) -> Iterator[TraceEvent]:
    """Write -> validate -> (repair) loop. Yields status, streamed config text, and verification events."""
    errors: list[str] | None = None
    for attempt in range(settings.MAX_REPAIRS + 1):
        yield TraceEvent(step="status", status="info", payload={"message":
            f"{_who()} is writing the configuration…" if attempt == 0 else
            f"Validation failed. {_who()} is repairing the draft (attempt {attempt + 1})…"})
        buf: list[str] = []
        for chunk in config_generator.stream(intent, context, errors, inject_mistake, attempt):
            buf.append(chunk)
            yield TraceEvent(step="llm_stream", status="info", payload={"delta": chunk, "attempt": attempt})
        cfg = config_generator.clean("".join(buf))
        yield TraceEvent(step="status", status="info", payload={"message": "Validating the draft against your intent…"})
        res = verify_dispatch(intent.target_device, cfg, intent)
        yield TraceEvent(step="verification", status="ok" if res.passed else "fail", payload={
            "attempt": attempt, "config": cfg, "checks": res.checks, "errors": res.errors, "passed": res.passed,
            "config_hash": res.config_hash, "signature": res.signature, "timestamp": res.timestamp})
        if res.passed:
            return
        errors = res.errors
