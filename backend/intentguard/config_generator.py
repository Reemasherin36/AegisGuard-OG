from pydantic import BaseModel
from backend.config.llm_client import generate_json
from backend.intentguard.acl import build_snippet
from backend.schemas.models import Intent

SYSTEM = ("You write a minimal Cisco IOS extended ACL snippet for the given intent. "
          "Return JSON {\"config_text\": \"...\"}. Never use 'permit ip any any'.")


class _Cfg(BaseModel):
    config_text: str


def generate(intent: Intent, context: list[str], errors: list[str] | None = None,
             inject_mistake: bool = False, attempt: int = 0) -> str:
    prompt = f"Intent: {intent.model_dump_json()}\nReference:\n" + "\n".join(context)
    task = "generate_config"
    if errors:
        prompt += "\nThe previous draft failed verification:\n" + "\n".join(errors) + "\nFix it."
        task = "repair_config"
    port = intent.port + 1 if (inject_mistake and attempt == 0) else None
    out = generate_json(task, SYSTEM, prompt, _Cfg,
                        mock=lambda: {"config_text": build_snippet(intent, port)})
    return out.config_text
