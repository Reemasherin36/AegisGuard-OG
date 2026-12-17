import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "mock")          # gemini | mock
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")  # Google retires names; override in .env if you get NOT_FOUND
HMAC_SECRET = os.getenv("HMAC_SECRET", "dev-secret-change-me")
VERIFIER = os.getenv("VERIFIER", "fallback")              # fallback | batfish
GATEWAY_ENABLED = os.getenv("GATEWAY_ENABLED", "1") == "1"
VERIFY_ENABLED = os.getenv("VERIFY_ENABLED", "1") == "1"
MAX_REPAIRS = int(os.getenv("MAX_REPAIRS", "3"))
ALLOWED_DEVICES = ["as2dept1", "as2dist1", "as2core1"]
SNAPSHOT_DIR = ROOT / "backend" / "topology" / "snapshot_v1"
POLICY_DIR = ROOT / "backend" / "policies"
AUDIT_FILE = ROOT / "backend" / "logs" / "audit.jsonl"
CACHE_DIR = ROOT / "backend" / ".llm_cache"
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")

JWT_SECRET = os.getenv("JWT_SECRET", "dev-jwt-secret-change-me")
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "0") == "1"      # set 1 in production (HTTPS only)
DB_PATH = ROOT / "backend" / "db" / "users.db"
MODEL_DIR = ROOT / "backend" / "ml" / "models"

# Speed controls: hybrid = regex parser first, LLM only if regex cannot read the request.
PARSER_MODE = os.getenv("PARSER_MODE", "hybrid")          # hybrid | llm
AGENT_LLM = os.getenv("AGENT_LLM", "0") == "1"            # 1 = also ask the LLM for the agent's tool plan
LLM_TIMEOUT_S = int(os.getenv("LLM_TIMEOUT_S", "60"))
GEMINI_THINKING = os.getenv("GEMINI_THINKING", "LOW")  # LOW | MEDIUM | HIGH | MINIMAL (not all models) | "" (model default). Lower = faster.
MOCK_STREAM_DELAY = float(os.getenv("MOCK_STREAM_DELAY", "0.012"))
# Accuracy mode: first draft uses GEMINI_MODEL (fast); repairs can use a stronger/slower model and thinking level.
GEMINI_REPAIR_MODEL = os.getenv("GEMINI_REPAIR_MODEL", "")
GEMINI_REPAIR_THINKING = os.getenv("GEMINI_REPAIR_THINKING", "")
