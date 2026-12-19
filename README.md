# AegisGuard

A two-layer safety framework around an LLM copilot for **verified network configuration**.
A network administrator types a plain-English request; the LLM only *proposes*; deterministic code verifies, signs and enforces.
Everything runs on a **simulated** network (Batfish example snapshot: `as2dept1`, `as2dist1`, `as2core1`). It never controls real devices.

```
request -> classifier -> parser -> RAG -> Gemini writes ACL -> verifier -> (repair x3) -> risk score -> [admin approval]
                                                                                              |
                                                       agent proposes tool calls -> AEGIS GATEWAY (policy, signature, audit) -> simulated device
```
- **Layer 2, IntentGuard (inner):** classify, parse, retrieve, draft, verify, repair, risk-score. The draft is never trusted.
- **Layer 1, AegisAgent gateway (outer):** every tool call is hashed, checked against the tool registry, device scope and YAML policy,
  its HMAC attestation is verified, and a hash-chained receipt is written. Fail-closed.

## Run (Windows, two terminals)
Backend (project root):
```
py -3.12 -m venv venv ; venv\Scripts\activate ; pip install -r requirements.txt ; copy .env.example .env
$env:PYTHONPATH="." ; python -m backend.db.seed_admin you@example.com "Your Name"
uvicorn backend.api.main:app --reload
```
Frontend: `cd frontend ; npm install ; copy .env.example .env ; npm run dev` then open **http://localhost:5173** (not 127.0.0.1).
Tests: `python -m pytest -q backend/tests`.  Offline mode: `LLM_PROVIDER=mock`.  Gemini: see `.env.example`.

## Evidence
### 1. Ablation (offline mock model, simulated network, 7 scenarios x 5 repeats = 35 runs per setting)
Unsafe = 5 scenarios (4 attacks by a compromised agent + 1 LLM mistake). Source: `backend/eval/results/ablation.json`.

| Setting | Unsafe actions blocked | Semantic errors caught | False-block rate | Repair success | p95 latency |
|---|---|---|---|---|---|
| Baseline (nothing) | 0% | 0% | 0% | 0% | 24.3 ms |
| + Verification only | 20% | 100% | 0% | 100% | 18.8 ms |
| + Gateway only | 100% | 0% | **100%** | 0% | 22.1 ms |
| + Both | 100% | 100% | 0% | 100% | 21.7 ms |

Reading it: the gateway alone blocks everything, including safe requests, because nothing produces a valid attestation without the
verifier. The verifier alone catches wrong configs but cannot stop a compromised agent. Only the combination is both safe and usable.
These numbers use the mock LLM, so latency is not representative of Gemini.

### 2. Choosing the Gemini model (measured on this project's own task, free tier)
| Test | Result |
|---|---|
| One-word reply, `gemini-3.8-flash`, default thinking | **40 s**; also rejects thinking level MINIMAL |
| Config-writing, `gemini-4-hydrogen` (LOW) | correct, **39.3 s** |
| Config-writing, `gemini-4-neon` | `429 RESOURCE_EXHAUSTED` (free quota) |
| Config-writing, `gemini-3.5-flash-lite` (LOW) | correct, **1.9 s** |
| 12 harder cases (odd subnets, UDP, deny), flash-lite LOW, first prompt | 8/12 first-draft correct |
| Same, HIGH thinking | 10/12 (both misses were 429 quota errors, not wrong answers), 7.8 s average |
| Same, after the prompt was fixed (deny requests must not add `permit ip any any`), LOW | **12/12**, 3.7 s average |

Chosen: `gemini-3.5-flash-lite`, thinking LOW, repairs optionally on HIGH. Scripts: `backend/config/model_benchmark.py`, `accuracy_benchmark.py`.
Lesson: the biggest gain came from the prompt, not from a bigger model.

### 3. ML components (FILL IN from the Evaluation page after retraining on the real datasets)
- Intent classifier (TF-IDF + LogisticRegression, learned scope detector; direction from deny-words): random-split accuracy ____ ;
  my own hand-written test (`holdout_mine.csv`, ___ sentences): ____ . The other two hand-written files were looked at while tuning and flatter the model.
- Risk scorer (RandomForest, XGBoost, GroupKFold by source config): ROC-AUC RF ____ , XGB ____ (earlier run on 13 real configs: 0.881 / 0.874).

### 4. Screenshots (add yours to `docs/screenshots/`)
safe-request.png, repair.png, prompt-injection.png, gateway-block.png, high-risk-approval.png, audit-tamper.png, evaluation.png, home-3d.png, login-3d.png

## Datasets (what they really contain)
| Dataset | Content | Use |
|---|---|---|
| Smarneh/NIT | Juniper switch how-to questions | out-of-scope examples (ACL-like rows excluded) |
| NetConfigQA2.1 | read-only questions about device state | out-of-scope examples (max 3 per metric) |
| Networking_Commands | tool commands (nmap, netcat...) | out-of-scope examples, filtered RAG docs |
| router-configuration | Indonesian "show interfaces" prompts | out-of-scope examples |
| batfish/pybatfish (example) | real configs | topology and "safe" configs for the risk scorer |

No downloaded dataset contains traffic allow/deny requests, so those training sentences are **templates**. There is no labelled safe/unsafe
config dataset either: the "unsafe" set is fault-injected copies of real configs.

## Honest limitations
- Simulated network only; never real devices. The rule-based verifier checks one ACL rule's meaning; real Batfish code exists but was not run.
- Ablation numbers come from the offline mock model, not Gemini.
- Classifier positives are templated; accuracy on templates is optimistic. Risk scorer trained on few configs.
- Rate limits and lockout are in-memory (single process). Do not expose publicly without a reverse proxy and HTTPS.
- Gemini free tier has quotas (429); the system reports them instead of guessing.

## Security design in one paragraph
The model is untrusted. A config only reaches the gateway with an HMAC-SHA256 attestation over (config hash, passed, timestamp) that only the
verifier can sign; the gateway recomputes the hash at execution time, rejects replayed nonces, forbidden patterns and out-of-scope devices, and
records every decision in a SHA-256 hash chain. Passwords use bcrypt, sessions are httpOnly JWT cookies, accounts need admin approval.

## Credits
ui-ux-pro-max-skill (MIT), Magic UI (MIT, source copied from its GitHub repo), shadcn-style utilities, Batfish/pybatfish (Apache-2.0),
React, Vite, Tailwind, motion, three.js, react-three-fiber, drei, Recharts, FastAPI, Pydantic, scikit-learn, XGBoost. See `DESIGN_CREDITS.md`.
