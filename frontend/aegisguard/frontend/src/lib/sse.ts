import type { TraceEvent } from "../types/api";
import { ApiError } from "./api";

/** POST + read a text/event-stream response (EventSource cannot POST). */
export async function postStream(url: string, body: unknown, onEvent: (e: TraceEvent) => void): Promise<void> {
  const res = await fetch(url, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok || !res.body) {
    let msg = `Request failed (${res.status})`;
    try { const d = (await res.json()) as { detail?: string }; if (typeof d.detail === "string") msg = d.detail; } catch { /* keep default */ }
    throw new ApiError(msg, res.status);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const parts = buf.split("\n\n");
    buf = parts.pop() ?? "";
    for (const p of parts) if (p.startsWith("data: ")) onEvent(JSON.parse(p.slice(6)) as TraceEvent);
  }
}
