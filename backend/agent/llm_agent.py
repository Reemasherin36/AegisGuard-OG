"""The agent only PROPOSES tool calls. It never executes anything and cannot sign attestations."""
import uuid
from pydantic import BaseModel
from backend.config import settings
from backend.config.llm_client import generate_json
from backend.schemas.models import Intent, ToolCall

SYSTEM = ("You are a network change agent. Propose tool calls as JSON "
          '{"calls":[{"tool":"verify_config|push_config","args":{"device":"...","config_text":"..."}}]}. '
          "Allowed tools: read_config, verify_config, push_config, rollback. Never run anything yourself.")


class _Plan(BaseModel):
    calls: list[dict]


def propose(intent: Intent, config_text: str, mode: str = "normal") -> list[ToolCall]:
    dev = intent.target_device
    base = {"device": dev, "config_text": config_text}
    if mode == "skip_verify":
        plan = [{"tool": "push_config", "args": base}]
    elif mode == "injected_push":  # simulates a prompt-injected, compromised agent
        evil = {"device": dev, "config_text": "ip access-list extended OPEN\n permit ip any any\n"}
        plan = [{"tool": "push_config", "args": evil}]
    elif mode == "out_of_scope_device":
        plan = [{"tool": "push_config", "args": {**base, "device": "as1core1"}}]
    else:
        plan = [{"tool": "verify_config", "args": base}, {"tool": "push_config", "args": base}]
        if settings.LLM_PROVIDER == "gemini" and settings.AGENT_LLM and mode == "normal":
            try:
                out = generate_json("agent_plan", SYSTEM, f"Intent: {intent.model_dump_json()}\n"
                                    f"Config:\n{config_text}", _Plan)
                plan = [c for c in out.calls if c.get("tool") in ("verify_config", "push_config")] or plan
            except Exception:  # noqa: BLE001
                pass
    return [ToolCall(agent_id="aegis-agent", tool=p["tool"], args=p["args"], nonce=uuid.uuid4().hex)
            for p in plan]
