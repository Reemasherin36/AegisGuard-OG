"""Test Gemini directly:  python -m backend.config.gemini_check
Prints the models your key can use, then times a tiny request with and without the thinking setting."""
import time
from google import genai
from google.genai import types
from backend.config import settings


def attempt(client, label, thinking):
    cfg = types.GenerateContentConfig(temperature=0)
    if thinking:
        cfg.thinking_config = types.ThinkingConfig(thinking_level=thinking)
    t0 = time.time()
    try:
        out = ""
        for ch in client.models.generate_content_stream(model=settings.GEMINI_MODEL, contents="Reply with exactly: ok", config=cfg):
            out += getattr(ch, "text", None) or ""
        print(f"  {label}: OK in {time.time() - t0:.1f}s -> {out.strip()[:40]!r}")
    except Exception as e:  # noqa: BLE001
        print(f"  {label}: FAILED after {time.time() - t0:.1f}s -> {str(e)[:300]}")


if __name__ == "__main__":
    print("provider:", settings.LLM_PROVIDER, "| model:", settings.GEMINI_MODEL, "| thinking:", settings.GEMINI_THINKING or "(default)")
    if not settings.GEMINI_API_KEY:
        raise SystemExit("GEMINI_API_KEY is empty in .env")
    client = genai.Client(api_key=settings.GEMINI_API_KEY, http_options=types.HttpOptions(timeout=60000))
    print("\nModels your key can use for text (names to put in GEMINI_MODEL):")
    try:
        names = [m.name.removeprefix("models/") for m in client.models.list()
                 if "generateContent" in (getattr(m, "supported_actions", None) or ["generateContent"])]
        for n in sorted(names)[:40]:
            print("  ", n)
    except Exception as e:  # noqa: BLE001
        print("  could not list models:", str(e)[:200])
    print(f"\nTiming a tiny request on {settings.GEMINI_MODEL}:")
    attempt(client, f"thinking={settings.GEMINI_THINKING or 'default'}", settings.GEMINI_THINKING or None)
    attempt(client, "no thinking setting", None)
