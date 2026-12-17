import { AnimatePresence, motion } from "motion/react";
import type { TraceEvent } from "../../types/api";

const dot: Record<string, string> = { ok: "bg-accent", fail: "bg-danger", info: "bg-muted-fg", start: "bg-muted-fg" };

function summary(e: TraceEvent): string {
  const p = e.payload;
  if (e.step === "gateway") return `${String(p.tool)} → ${String(p.decision)}: ${String(p.reason)}`;
  if (e.step === "classifier") return `${String(p.intent_type)} (${String(p.confidence)})`;
  if (e.step === "verification") return p.skipped ? "skipped" : `attempt ${String(p.attempt)}: ${e.status === "ok" ? "passed" : "failed"}`;
  if (e.step === "outcome") return String(p.result);
  if (e.step === "status") return String(p.message);
  if (e.step === "agent_proposal") return `proposes ${String(p.tool)} on ${String(p.device)}`;
  if (e.step === "risk") return `${String(p.level)} (${String(p.score)})`;
  if (e.step === "intent") return e.status === "ok" ? `${String(p.action)} ${String(p.protocol)}/${String(p.port)} on ${String(p.target_device)}` : String(p.error);
  return e.status;
}

export default function TraceTimeline({ events }: { events: TraceEvent[] }) {
  if (!events.length) return <p className="text-sm text-muted-fg">No requests yet. Submit one above.</p>;
  return (
    <ol className="space-y-2" aria-live="polite">
      <AnimatePresence initial={false}>
        {events.map((e, i) => (
          <motion.li key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 text-sm">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot[e.status]}`} />
            <span><span className="font-mono text-muted-fg">{e.step}</span> {summary(e)}</span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
