"""FastAPI app. Run: uvicorn backend.api.main:app --reload   (auth is added in build step 13)"""
import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from backend.config import settings
from backend.core import orchestrator
from backend.gateway import audit_log
from backend.api import routes_auth, security as sec
from fastapi import Depends, Request

app = FastAPI(title="AegisGuard API", version="0.2.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.CORS_ORIGINS,
                   allow_credentials=True, allow_methods=["GET", "POST", "PATCH", "DELETE"], allow_headers=["Content-Type"])


class RunRequest(BaseModel):
    text: str = Field(min_length=3, max_length=500)
    agent_mode: str = "normal"      # normal | skip_verify | spoofed | injected_push | out_of_scope_device
    inject_mistake: bool = False


class ApproveRequest(BaseModel):
    run_id: str
    approved: bool


def _sse(events):
    for e in events:
        yield f"data: {json.dumps(e.model_dump())}\n\n"


@app.get("/health")
def health():
    return {"status": "ok", "llm": settings.LLM_PROVIDER, "verifier": settings.VERIFIER}


app.include_router(routes_auth.router)


@app.post("/run")
def run(req: RunRequest, request: Request, user: dict = Depends(sec.current_user)):
    sec.rate_limit(request, "run", 30)
    return StreamingResponse(_sse(orchestrator.run(req.text, req.agent_mode, req.inject_mistake)),
                             media_type="text/event-stream")


@app.post("/approve")
def approve(req: ApproveRequest, admin: dict = Depends(sec.require_admin)):
    return StreamingResponse(_sse(orchestrator.approve(req.run_id, req.approved)),
                             media_type="text/event-stream")


@app.get("/audit")
def audit(user: dict = Depends(sec.current_user)):
    entries = audit_log.read_all()
    ok, broken = audit_log.verify_chain(entries)
    return {"entries": entries, "chain_valid": ok, "first_broken_index": broken}


@app.post("/audit/tamper-test")
def tamper(user: dict = Depends(sec.current_user)):
    return audit_log.tamper_test()


def _res(name: str):
    f = settings.ROOT / "backend" / "eval" / "results" / name
    return json.loads(f.read_text()) if f.exists() else None


@app.get("/eval/results")
def eval_results():
    r = _res("ablation.json")
    return {"results": r, "classifier": _res("classifier_metrics.json"), "risk": _res("risk_metrics.json"),
            "replay": _res("replay.json"), "message": None if r else "Awaiting evaluation"}
