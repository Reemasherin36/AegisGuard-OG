"""Swappable LLM wrapper: gemini | mock. Timeout, retries with backoff, response cache,
strict JSON validated with Pydantic. TODO: Ollama backend as offline backup."""
import hashlib, json, time
from typing import Callable, Iterator, Type, TypeVar
from pydantic import BaseModel
from backend.config import settings

T = TypeVar("T", bound=BaseModel)


class LLMError(Exception):
    pass


def _gemini_call(system: str, prompt: str) -> str:
    # Verify against the google-genai docs if the SDK changes (ai.google.dev/gemini-api/docs).
    from google import genai
    from google.genai import types
    client = genai.Client(api_key=settings.GEMINI_API_KEY,
                          http_options=types.HttpOptions(timeout=settings.LLM_TIMEOUT_S * 1000))  # milliseconds
    resp = client.models.generate_content(
        model=settings.GEMINI_MODEL, contents=prompt,
        config=types.GenerateContentConfig(system_instruction=system, temperature=0,
                                           response_mime_type="application/json"))
    return resp.text


TRANSIENT = ("429", "500", "503", "UNAVAILABLE", "RESOURCE_EXHAUSTED", "timed out", "timeout", "DEADLINE")


def generate_json(task: str, system: str, prompt: str, model: Type[T],
                  mock: Callable[[], dict] | None = None, retries: int = 3) -> T:
    key = hashlib.sha256(f"{settings.LLM_PROVIDER}|{settings.GEMINI_MODEL}|{task}|{system}|{prompt}".encode()).hexdigest()
    cache = settings.CACHE_DIR / f"{key}.json"
    if settings.LLM_PROVIDER == "gemini" and cache.exists():
        return model.model_validate_json(cache.read_text(encoding="utf-8"))
    last: Exception | None = None
    bad_output = 0
    for attempt in range(retries):
        try:
            if settings.LLM_PROVIDER == "mock":
                if mock is None:
                    raise LLMError(f"no mock for task {task}")
                raw = json.dumps(mock())
            elif settings.LLM_PROVIDER == "gemini":
                raw = _gemini_call(system, prompt).strip().removeprefix("```json").removesuffix("```")
            else:
                raise LLMError(f"unknown provider {settings.LLM_PROVIDER}")
            out = model.model_validate_json(raw)
            if settings.LLM_PROVIDER == "gemini":
                settings.CACHE_DIR.mkdir(parents=True, exist_ok=True)
                cache.write_text(out.model_dump_json(), encoding="utf-8")
            return out
        except LLMError:
            raise
        except Exception as e:  # noqa: BLE001
            last, msg = e, str(e)
            if any(k in msg for k in ("NOT_FOUND", "PERMISSION_DENIED", "API_KEY_INVALID", "UNAUTHENTICATED")):
                hint = ("Model not found. Set GEMINI_MODEL in .env to a current model name from Google AI Studio."
                        if "NOT_FOUND" in msg else "Check GEMINI_API_KEY in .env.")
                raise LLMError(f"{task}: {hint} (provider said: {msg[:160]})") from e   # retrying cannot help
            if any(k in msg for k in TRANSIENT):
                time.sleep(min(2 ** attempt, 4))                                       # rate limit / outage: short backoff
                continue
            bad_output += 1                                                            # model answered, but badly
            if bad_output >= 2:
                break
    raise LLMError(f"{task} failed: {str(last)[:200]}")


def stream_text(task: str, system: str, prompt: str, model: str | None = None, thinking: str | None = None) -> Iterator[str]:
    """Yield text chunks as Gemini writes them. Cached by prompt; fast-fails on bad model/key."""
    from google import genai
    from google.genai import types
    model = model or settings.GEMINI_MODEL
    level = settings.GEMINI_THINKING if thinking is None else thinking
    key = hashlib.sha256(f"{model}|{level}|{task}|{system}|{prompt}".encode()).hexdigest()
    cache = settings.CACHE_DIR / f"{key}.txt"
    if cache.exists():
        yield cache.read_text(encoding="utf-8")
        return
    client = genai.Client(api_key=settings.GEMINI_API_KEY,
                          http_options=types.HttpOptions(timeout=settings.LLM_TIMEOUT_S * 1000))
    ladder: list[str | None] = [lv for lv in dict.fromkeys([level, "LOW"]) if lv] + [None]
    li = 0                      # thinking ladder: configured level -> LOW -> model default
    last_msg = ""
    for attempt in range(6):
        cfg = types.GenerateContentConfig(system_instruction=system, temperature=0)
        if ladder[li]:
            cfg.thinking_config = types.ThinkingConfig(thinking_level=ladder[li])
        got: list[str] = []
        try:
            for chunk in client.models.generate_content_stream(model=model, contents=prompt, config=cfg):
                t = getattr(chunk, "text", None) or ""
                if t:
                    got.append(t)
                    yield t
            if not got:
                last_msg = "the model returned no text (empty answer)"
                continue
            settings.CACHE_DIR.mkdir(parents=True, exist_ok=True)
            cache.write_text("".join(got), encoding="utf-8")
            return
        except Exception as e:  # noqa: BLE001
            msg = last_msg = str(e)
            if any(k in msg for k in ("NOT_FOUND", "PERMISSION_DENIED", "API_KEY_INVALID", "UNAUTHENTICATED")):
                hint = ("Model not found. Set GEMINI_MODEL in .env to a current model name from Google AI Studio."
                        if "NOT_FOUND" in msg else "Check GEMINI_API_KEY in .env.")
                raise LLMError(f"{task}: {hint} (provider said: {msg[:160]})") from e
            if got:
                raise LLMError(f"{task}: stream interrupted: {msg[:160]}") from e
            if li < len(ladder) - 1 and ("thinking" in msg.lower() or "INVALID_ARGUMENT" in msg):
                li += 1                       # this model rejects that thinking level: try the next one
                continue
            if any(k in msg for k in TRANSIENT):
                time.sleep(min(2 ** attempt, 4))
                continue
            raise LLMError(f"{task} failed: {msg[:200]}") from e
    raise LLMError(f"{task}: no answer after retries. Last problem: {last_msg[:220]}")
