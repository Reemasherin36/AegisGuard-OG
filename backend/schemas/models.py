"""Data contracts shared by every module (mirror these in frontend/src/types/api.ts)."""
from __future__ import annotations
from datetime import datetime, timezone
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class Intent(BaseModel):
    intent_id: str
    raw_text: str
    source: str
    destination: str
    port: int = Field(ge=1, le=65535)
    protocol: Literal["tcp", "udp"]
    action: Literal["allow", "deny"]
    target_device: str


class ToolCall(BaseModel):
    agent_id: str
    tool: str
    args: dict[str, Any]
    nonce: str
    timestamp: str = Field(default_factory=now_iso)


class PolicyDecision(BaseModel):
    decision: Literal["ALLOW", "DENY"]
    reason: str
    policy_id: Optional[str] = None
    action_hash: str


class VerificationResult(BaseModel):
    passed: bool
    checks: list[dict[str, Any]] = []
    errors: list[str] = []
    config_hash: str
    signature: Optional[str] = None
    timestamp: str = Field(default_factory=now_iso)


class AuditReceipt(BaseModel):
    prev_hash: str
    action_hash: str
    decision: str
    reason: str
    timestamp: str = Field(default_factory=now_iso)
    receipt_hash: str = ""


class ClassifierResult(BaseModel):
    intent_type: str
    confidence: float
    in_scope: bool


class RiskResult(BaseModel):
    score: float
    level: Literal["low", "medium", "high"]
    top_features: dict[str, float] = {}
    ml_delta: Optional[float] = None


class TraceEvent(BaseModel):
    step: str
    status: Literal["start", "ok", "fail", "info"]
    payload: dict[str, Any] = {}
    timestamp: str = Field(default_factory=now_iso)


if __name__ == "__main__":
    print(Intent(intent_id="i1", raw_text="x", source="Interns", destination="fileserver",
                 port=445, protocol="tcp", action="allow", target_device="as2dept1"))
    try:
        Intent(intent_id="i2", raw_text="x", source="a", destination="b", port=70000,
               protocol="tcp", action="allow", target_device="as2dept1")
    except Exception as e:
        print("port 70000 rejected as expected")
