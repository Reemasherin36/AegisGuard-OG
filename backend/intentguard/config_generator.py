"""Gemini writes the configuration (streamed). The offline mock imitates a model with a small mistake option."""
import re, time
from typing import Iterator
from backend.config import llm_client, settings
from backend.intentguard.acl import acl_name, build_snippet, resolve
from backend.schemas.models import Intent

SYSTEM = ("You are a careful network engineer writing Cisco IOS configuration. Output ONLY configuration lines: "
          "no markdown, no code fences, no commentary. Use wildcard masks (not subnet masks) and 'host A.B.C.D' for a single "
          "address. Follow least privilege: output the ACL header line and exactly ONE rule line that does exactly what is asked. "
          "For a deny request output ONLY the deny line: do NOT add 'permit ip any any' or any other permit line, because another "
          "policy handles all other traffic. No comment lines (!), no remark lines, no 'exit', no explanations.")


def _prompt(i: Intent, context: list[str], errors: list[str] | None) -> str:
    p = (f"Write an extended ACL named {acl_name(i)} that implements this request.\n"
         f"Request: {i.raw_text}\nAction: {'permit' if i.action == 'allow' else 'deny'}\nProtocol: {i.protocol}\n"
         f"Port: {i.port}\nSource network (CIDR): {resolve(i.source)}\nDestination network (CIDR): {resolve(i.destination)}\n"
         f"Target device: {i.target_device}\nReference rules:\n" + "\n".join(f"- {c}" for c in context))
    if errors:
        p += "\n\nYour previous draft FAILED these checks:\n" + "\n".join(f"- {e}" for e in errors) + "\nOutput the full corrected configuration."
    return p


def clean(text: str) -> str:
    text = re.sub(r"```[a-zA-Z]*", "", text).replace("```", "")
    lines = [l.rstrip() for l in text.strip().splitlines() if not l.strip().lower().startswith(("!", "remark", "exit", "end"))]
    return "\n".join(lines) + "\n"


def stream(intent: Intent, context: list[str], errors: list[str] | None = None,
           inject_mistake: bool = False, attempt: int = 0) -> Iterator[str]:
    if settings.LLM_PROVIDER == "gemini":
        if errors and settings.GEMINI_REPAIR_MODEL:     # repairs: stronger model, deeper thinking
            yield from llm_client.stream_text("repair_config", SYSTEM, _prompt(intent, context, errors),
                                              model=settings.GEMINI_REPAIR_MODEL,
                                              thinking=settings.GEMINI_REPAIR_THINKING or None)
        else:
            yield from llm_client.stream_text("generate_config", SYSTEM, _prompt(intent, context, errors))
        return
    text = build_snippet(intent, intent.port + 1 if (inject_mistake and attempt == 0) else None)
    for k in range(0, len(text), 4):          # imitate a streaming model so the UI can be tested offline
        if settings.MOCK_STREAM_DELAY:
            time.sleep(settings.MOCK_STREAM_DELAY)
        yield text[k:k + 4]


def generate(intent: Intent, context: list[str], errors: list[str] | None = None,
             inject_mistake: bool = False, attempt: int = 0) -> str:
    return clean("".join(stream(intent, context, errors, inject_mistake, attempt)))
