"""Race candidate Gemini models on the REAL config-writing job.
Run:  python -m backend.config.model_benchmark      (takes 1-3 minutes; uses your free-tier quota a little)
It prints time-to-first-text, total time, and whether our verifier accepted the config."""
import sys, tempfile, time
from pathlib import Path
from backend.config import llm_client, settings
from backend.intentguard import config_generator
from backend.intentguard.fallback_verifier import verify
from backend.schemas.models import Intent

CANDIDATES = ["gemini-4-hydrogen", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite",
              "gemini-3.5-flash", "gemini-2.5-flash", "gemini-3.8-flash"]

if __name__ == "__main__":
    if not settings.GEMINI_API_KEY:
        raise SystemExit("GEMINI_API_KEY is empty in .env")
    models = sys.argv[1:] or CANDIDATES
    intent = Intent(intent_id="bench0001", raw_text="Allow the Interns VLAN to reach the file server on port 445 only",
                    source="Interns VLAN", destination="file server", port=445, protocol="tcp", action="allow", target_device="as2dept1")
    prompt = config_generator._prompt(intent, ["Use wildcard masks.", "Never use permit ip any any."], None)
    settings.CACHE_DIR = Path(tempfile.mkdtemp())
    settings.LLM_TIMEOUT_S = 60
    rows = []
    for m in models:
        settings.GEMINI_MODEL = m
        t0, first, out = time.time(), None, ""
        try:
            for ch in llm_client.stream_text("bench", config_generator.SYSTEM, prompt):
                first = first or time.time() - t0
                out += ch
            cfg = config_generator.clean(out)
            ok = verify("as2dept1", cfg, intent).passed
            rows.append((m, f"{first:.1f}s", f"{time.time() - t0:.1f}s", "PASS" if ok else "WRONG CONFIG"))
        except Exception as e:  # noqa: BLE001
            rows.append((m, "-", f"{time.time() - t0:.1f}s", "ERROR " + str(e)[:70]))
        print(rows[-1], flush=True)
    print("\nmodel | first text | total | verifier")
    for r in rows:
        print(" | ".join(r))
    good = sorted((r for r in rows if r[3] == "PASS"), key=lambda r: float(r[2][:-1]))
    print("\nFastest correct model:", good[0][0] if good else "none passed - send me this output")
