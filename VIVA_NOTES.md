# Viva notes: two likely questions per module (with short answers)

## Core ideas
1. **Why not just trust the LLM?** It can be confidently wrong or be prompt-injected. So it only proposes; verification and enforcement are deterministic code.
2. **What does "neuro-symbolic" mean here?** Neural parts (Gemini, classifier, risk model) propose or score; symbolic parts (verifier, policy, signatures) decide.
3. **What is fail-closed?** Any error, missing field or doubt becomes DENY or escalation to a human, never a silent allow.

## schemas/models.py
- *Why Pydantic?* Validates every contract (e.g. port 1-65535) so bad data cannot travel between modules.
- *Name a contract.* `ToolCall`, `PolicyDecision`, `VerificationResult`, `AuditReceipt`, `TraceEvent`.

## topology / store
- *What is the network?* Batfish's example snapshot; devices as2dept1, as2dist1, as2core1 are in scope.
- *What does push do?* Appends the ACL to an overlay copy of one device config; rollback deletes the overlay. No real device.

## fallback_verifier.py (and batfish_verifier.py)
- *What does it check?* Device in topology and scope, no `permit ip any any`, no telnet, valid ACL syntax, every permit names a port,
  a rule that matches the intent, and no extra permits (least privilege).
- *How does it compare rules?* It parses each line into networks with Python's `ipaddress`, so `host X`, `X 0.0.0.0` and `eq microsoft-ds` all match. Batfish is optional and untested.

## attestation.py
- *What is signed?* HMAC-SHA256 over `config_hash|passed|timestamp` with a secret from `.env`.
- *Why HMAC, not a public-key signature?* Verifier and gateway are one trust domain, so a shared secret is simpler; `compare_digest` avoids timing leaks. Public-key signatures would suit separate services.

## policy_engine.py (YAML)
- *Why YAML and not Cedar?* Small data files plus one Python function are easy to read and defend; Cedar was out of scope.
- *Give a policy.* P1: `push_config` may not contain `permit ip any any` or `transport input telnet`, only on the three in-scope devices.

## audit_log.py
- *How does the chain work?* Each receipt stores the previous receipt's hash; its own hash covers prev hash, action hash, decision, reason, timestamp.
- *What does the tamper test show?* It edits a copy of one entry in memory; every later hash no longer matches, so verification reports the first broken index.

## aegis_gateway.py
- *Order of checks?* Replay nonce, registry/scope/policy, then for `push_config` the attestation with the config hash recomputed at execution time.
- *Why recompute the hash?* So a config swapped after verification is a hard block (it no longer matches the signed hash).

## classifier (ml/intent_classifier.py)
- *How does it work?* TF-IDF plus Logistic Regression judges "in scope vs out of scope"; a request is in scope only if it also names a port or service. Allow/deny direction comes from deny-words.
- *Limitation?* Positive examples are templates; random-split accuracy is optimistic, so I report hand-written tests, one of them written by me after tuning.

## intent_parser.py
- *Why hybrid?* A regex reads plain requests instantly; unusual phrasing goes to Gemini. Sentences with negations ("do not allow") go to the careful parse, because a regex could read them as allow.
- *What if parser and classifier disagree on direction?* The orchestrator escalates to a human instead of guessing.

## rag.py
- *What does RAG add?* Reference rules (ACL syntax, wildcard masks, "never permit any any") in the prompt. FAISS + MiniLM code exists but untested; keyword retrieval runs.
- *Honest value?* For a one-rule ACL the effect is small; the dataset I found (Networking_Commands) is mostly Linux tools.

## config_generator.py and llm_client.py
- *How is Gemini used?* The prompt gives networks, port, action; Gemini writes the ACL and streams it to the UI. Comments and fences are stripped before checking.
- *What if Gemini fails?* Timeouts, quota (429) and bad model names are reported exactly; the request escalates; nothing is applied.
- *Why that model?* Measured: flash-lite 12/12 at 3.7 s vs Hydrogen 39 s; thinking steps down automatically if a level is unsupported.

## repair_loop.py
- *How does repair work?* Failed checks go back to Gemini (up to 3 times, optionally a stronger repair model); still failing means escalate to a human.
- *Why is a final applied config trustworthy?* Only a draft that passes the verifier gets a signed attestation.

## risk_scorer.py
- *What is the score?* Rule weights on the snippet plus a RandomForest's *increase* in risk when the change is added to the running config; thresholds 0.4 and 0.7.
- *Why GroupKFold?* Unsafe configs are near-copies of safe ones; random folds would leak, so folds are grouped by source config.

## orchestrator.py
- *What does it do?* Runs the fixed pipeline steps, streams TraceEvents, then lets the agent propose tool calls through the gateway.
- *Why is the agent not allowed to parse or generate?* Those are pipeline steps; the agent can only call four tools (read, verify, push, rollback).

## API and auth
- *How are passwords and sessions protected?* bcrypt hashes, JWT in an httpOnly cookie, lockout after 5 failures, rate limits, signup needs admin approval.
- *Weakness?* Limits are in-memory (one process); production needs HTTPS and a reverse proxy.

## Evaluation
- *What does the ablation prove?* Verification alone misses a compromised agent; the gateway alone blocks safe requests too; both together block all five unsafe cases with 0% false blocks.
- *What are the caveats?* Mock model, simulated network, small scenario set (7 x 5 runs).

## Hard questions
- *Is 100% safe credible?* It is 100% on these five scenarios only. It shows the layers work; it is not a proof for all inputs.
- *Why is it simulated?* Safety; the same code path would target a real device only after separate testing.
- *Biggest thing you learned?* Prompt wording moved first-draft accuracy from 8/12 to 12/12 more than changing models did.
