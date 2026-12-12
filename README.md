# AegisGuard

Two-layer safety framework around an LLM copilot for verified network configuration.
Layer 1 = AegisAgent gateway (zero-trust, HMAC attestation, hash-chained audit). Layer 2 = IntentGuard
(classify -> parse -> RAG -> generate -> verify -> repair -> risk -> human approval).
Runs on a SIMULATED network (Batfish example snapshot: as2dept1 / as2dist1 / as2core1). Never controls real devices.

## Run (Windows, two terminals)
Backend:
    py -3.12 -m venv venv ; venv\Scripts\activate ; pip install -r requirements.txt ; copy .env.example .env
    $env:PYTHONPATH="." ; python -m backend.db.seed_admin you@example.com "Your Name"
    uvicorn backend.api.main:app --reload
Frontend:
    cd frontend ; npm install ; copy .env.example .env ; npm run dev     (http://localhost:5173)
Tests: `python -m pytest -q backend/tests` (12 tests).  Use http://localhost:5173 (not 127.0.0.1) so cookies work.
Offline mode: LLM_PROVIDER=mock (default). Gemini: LLM_PROVIDER=gemini + GEMINI_API_KEY in .env.

## Datasets (run on your own PC; Hugging Face was not reachable from the build sandbox)
    pip install -r requirements-data.txt
    python -m backend.data.fetch_datasets          # prints columns, rows, license, 3 samples per dataset
    python -m backend.ml.prepare_intents           # adds dataset rows to the seed intents
    python -m backend.ml.train_intent_classifier
    python -m backend.ml.train_risk
    python -m backend.eval.run_ablation
If a download fails (gated dataset or wrong name) the script prints why and continues. For gated sets run
`huggingface-cli login` first. Details: backend/data/DATASETS.md.

## Honest notes (state these in the viva)
- Intent classifier: shipped model is trained on templated SEED data (accuracy is optimistic); retrain after fetching datasets.
- Risk scorer: safe = real Batfish configs (13), unsafe = fault-injected copies; GroupKFold by source config; small data.
- Ablation numbers use the mock LLM + rule-based verifier on a simulated network. Agent modes are security test hooks.
- Batfish verifier and FAISS/MiniLM RAG are implemented but were NOT run in the build sandbox (no Docker / model download).
  If Batfish is unreachable the system falls back to the rule-based verifier automatically.
- The frontend was type-checked and built, but not viewed in a browser by the builder.
