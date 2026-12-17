export const STAGES = ["Intent", "Classifier", "Retrieval", "LLM draft", "Verifier", "Risk score", "Gateway", "Approval"];
export const STAGE_INFO = [
  "An administrator describes the change in plain English.",
  "A trained classifier turns the request into a typed intent and rejects anything out of scope or hostile.",
  "Config-syntax and security rules are retrieved so the draft starts from facts, not guesses.",
  "The language model drafts a configuration. The draft is never trusted.",
  "The draft is verified against the intent. Failures go through up to three repairs, then to a human.",
  "A machine-learning scorer rates the change. High-risk changes wait for an administrator.",
  "Every tool call is hashed, policy-checked and signature-verified. Fail-closed, with a hash-chained receipt.",
  "Administrators approve or reject high-risk changes. Every decision is recorded.",
];
