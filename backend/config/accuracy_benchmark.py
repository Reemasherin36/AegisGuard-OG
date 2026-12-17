"""Accuracy test: 12 harder intents (odd subnet sizes, UDP, deny rules, named hosts).
Counts how often the model's FIRST draft passes the verifier, and how long it takes.
Run:  python -m backend.config.accuracy_benchmark gemini-3.5-flash-lite gemini-4-hydrogen --thinking LOW --n 12
(Hydrogen is slow: use --n 6 first. Each model's cases run 3 at a time.)"""
import argparse, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from backend.config import llm_client, settings
from backend.intentguard import config_generator
from backend.intentguard.fallback_verifier import verify
from backend.schemas.models import Intent

CASES = [  # source, destination, port, protocol, action
    ("10.20.0.0/24", "10.30.0.10/32", 445, "tcp", "allow"), ("10.21.0.0/22", "10.30.0.0/24", 443, "tcp", "allow"),
    ("192.168.5.32/27", "10.30.0.20/32", 22, "tcp", "allow"), ("172.16.0.0/16", "10.30.0.30/32", 53, "udp", "deny"),
    ("10.22.0.0/24", "10.30.0.20/32", 80, "tcp", "deny"), ("10.20.4.0/23", "10.30.0.10/32", 3389, "tcp", "deny"),
    ("10.0.0.0/8", "10.30.0.0/28", 8080, "tcp", "allow"), ("192.168.100.128/25", "10.30.0.0/29", 123, "udp", "allow"),
    ("10.20.0.5/32", "10.30.0.10/32", 22, "tcp", "allow"), ("10.20.0.0/24", "10.40.0.0/20", 443, "tcp", "allow"),
    ("100.64.0.0/10", "10.30.0.20/32", 8443, "tcp", "deny"), ("10.21.8.0/21", "10.30.0.30/32", 631, "tcp", "allow"),
]


def intent_for(i: int) -> Intent:
    s, d, p, proto, act = CASES[i]
    return Intent(intent_id=f"acc{i:03d}", raw_text=f"{act.capitalize()} {s} to reach {d} on {proto} port {p}", source=s,
                  destination=d, port=p, protocol=proto, action=act, target_device="as2dept1")


def run_case(model: str, thinking: str | None, i: int):
    it = intent_for(i)
    t0 = time.time()
    try:
        out = "".join(llm_client.stream_text("acc", config_generator.SYSTEM, config_generator._prompt(it, ["Use wildcard masks."], None),
                                             model=model, thinking=thinking))
        cfg = config_generator.clean(out)
        res = verify("as2dept1", cfg, it)
        return i, res.passed, time.time() - t0, ("; ".join(res.errors)[:160] + "\n      MODEL WROTE: " + cfg.replace("\n", " | ")[:220]) if not res.passed else ""
    except Exception as e:  # noqa: BLE001
        return i, False, time.time() - t0, "ERROR " + str(e)[:80]


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("models", nargs="+")
    ap.add_argument("--thinking", default=None, help="LOW | MEDIUM | HIGH (default: your .env value)")
    ap.add_argument("--n", type=int, default=12)
    ap.add_argument("--workers", type=int, default=2, help="parallel requests (lower = fewer 429 quota errors)")
    a = ap.parse_args()
    if not settings.GEMINI_API_KEY:
        raise SystemExit("GEMINI_API_KEY is empty in .env")
    settings.CACHE_DIR = Path(tempfile.mkdtemp())
    settings.LLM_TIMEOUT_S = 120
    summary = []
    for m in a.models:
        with ThreadPoolExecutor(max_workers=a.workers) as ex:
            rows = sorted(ex.map(lambda i: run_case(m, a.thinking, i), range(min(a.n, len(CASES)))))
        ok = sum(r[1] for r in rows)
        for r in rows:
            if not r[1]:
                print(f"  {m} case {r[0]} FAILED: {r[3]}")
        avg = sum(r[2] for r in rows) / len(rows)
        summary.append((m, ok, len(rows), avg))
        print(f"{m} (thinking={a.thinking or settings.GEMINI_THINKING}): first-draft correct {ok}/{len(rows)}, avg {avg:.1f}s", flush=True)
    print("\nRanking by accuracy, then speed:")
    for m, ok, n, avg in sorted(summary, key=lambda x: (-x[1], x[3])):
        print(f"  {m}: {ok}/{n} correct, {avg:.1f}s average")
