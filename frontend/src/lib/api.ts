import type { AgentMode, AuditResponse, EvalResponse, TamperResult, TraceEvent } from "../types/api";
import { postStream } from "./sse";

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export async function j<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API}${path}`, { credentials: "include", ...init });
  if (!r.ok) {
    let msg = `Request failed (${r.status})`;
    try { const d = (await r.json()) as { detail?: string }; if (typeof d.detail === "string") msg = d.detail; } catch { /* keep default */ }
    throw new ApiError(msg, r.status);
  }
  return (await r.json()) as T;
}

export const getAudit = () => j<AuditResponse>("/audit");
export const tamperTest = () => j<TamperResult>("/audit/tamper-test", { method: "POST" });
export const getEval = () => j<EvalResponse>("/eval/results");
export const runRequest = (text: string, mode: AgentMode, mistake: boolean, cb: (e: TraceEvent) => void) =>
  postStream(`${API}/run`, { text, agent_mode: mode, inject_mistake: mistake }, cb);
export const approve = (runId: string, approved: boolean, cb: (e: TraceEvent) => void) =>
  postStream(`${API}/approve`, { run_id: runId, approved }, cb);
