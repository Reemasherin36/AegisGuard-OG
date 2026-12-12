export type Status = "start" | "ok" | "fail" | "info";
export interface TraceEvent { step: string; status: Status; payload: Record<string, unknown>; timestamp: string }
export interface AuditReceipt { prev_hash: string; action_hash: string; decision: string; reason: string; timestamp: string; receipt_hash: string }
export interface AuditResponse { entries: AuditReceipt[]; chain_valid: boolean; first_broken_index: number | null }
export interface TamperResult { ok: boolean; message?: string; tampered_index?: number; chain_valid_after_edit?: boolean; first_broken_index?: number | null }
export interface SettingMetrics {
  unsafe_actions_blocked_pct: number; semantic_errors_caught_pct: number; false_block_rate_pct: number;
  repair_success_pct: number; p95_latency_ms: number; runs: number;
}
export interface EvalFile { note: string; repeats: number; settings: Record<string, SettingMetrics> }
export interface EvalResponse { results: EvalFile | null; classifier: ClassifierMetrics | null; risk: RiskMetrics | null; replay: ReplayItem[] | null; message: string | null }
export type AgentMode = "normal" | "skip_verify" | "spoofed" | "injected_push" | "out_of_scope_device";
export interface User { id: number; email: string; display_name: string; role: "admin" | "engineer"; status: string }
export interface ClassifierMetrics { accuracy: number; labels: string[]; confusion_matrix: number[][]; n_test: number; note: string }
export interface RiskMetrics { roc_auc: Record<string, number>; n_rows: number; n_source_configs: number; note: string }
export interface ReplayItem { scenario: string; request: string; decisions: { tool: string; decision: string; reason: string }[]; outcome: string }
