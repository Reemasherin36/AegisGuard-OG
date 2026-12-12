import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "mock")          # gemini | mock
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")  # check AI Studio for current Flash name
HMAC_SECRET = os.getenv("HMAC_SECRET", "dev-secret-change-me")
VERIFIER = os.getenv("VERIFIER", "fallback")              # fallback | batfish
GATEWAY_ENABLED = os.getenv("GATEWAY_ENABLED", "1") == "1"
VERIFY_ENABLED = os.getenv("VERIFY_ENABLED", "1") == "1"
MAX_REPAIRS = 3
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
