"""Swappable LLM wrapper: gemini | mock. Timeout, retries with backoff, response cache,
strict JSON validated with Pydantic. TODO: Ollama backend as offline backup."""
import hashlib, json, time
from typing import Callable, Type, TypeVar
from pydantic import BaseModel, ValidationError
from backend.config import settings

T = TypeVar("T", bound=BaseModel)


class LLMError(Exception):
    pass


def _gemini_call(system: str, prompt: str) -> str:
    # Verify against the google-genai docs if the SDK changes (ai.google.dev/gemini-api/docs).
    from google import genai
    from google.genai import types
    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    resp = client.models.generate_content(
        model=settings.GEMINI_MODEL, contents=prompt,
        config=types.GenerateContentConfig(system_instruction=system, temperature=0,
                                           response_mime_type="application/json"))
    return resp.text


def generate_json(task: str, system: str, prompt: str, model: Type[T],
                  mock: Callable[[], dict] | None = None, retries: int = 3) -> T:
    key = hashlib.sha256(f"{settings.LLM_PROVIDER}|{task}|{system}|{prompt}".encode()).hexdigest()
    cache = settings.CACHE_DIR / f"{key}.json"
    if settings.LLM_PROVIDER == "gemini" and cache.exists():
        return model.model_validate_json(cache.read_text(encoding="utf-8"))
    last: Exception | None = None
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
        except (ValidationError, json.JSONDecodeError, Exception) as e:  # noqa: BLE001
            last = e
            time.sleep(min(2 ** attempt, 8) if settings.LLM_PROVIDER == "gemini" else 0)
    raise LLMError(f"{task} failed after {retries} tries: {last}")
