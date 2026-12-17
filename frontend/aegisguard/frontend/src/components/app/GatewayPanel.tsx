import { motion } from "motion/react";
import { ShieldCheck, ShieldX } from "lucide-react";
import type { TraceEvent } from "../../types/api";

export default function GatewayPanel({ events }: { events: TraceEvent[] }) {
  if (!events.length) return <p className="text-sm text-muted-fg">No tool calls yet. The agent only proposes; every call lands here first.</p>;
  return (
    <ul className="space-y-3">
      {events.map((e, i) => {
        const ok = e.payload.decision === "ALLOW";
        return (
          <motion.li key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}
            className={`flex items-center gap-4 rounded-xl border p-4 ${ok ? "border-accent/40" : "border-danger/60 bg-danger/5"}`}>
            {ok ? <ShieldCheck className="shrink-0 text-accent" /> : <ShieldX className="shrink-0 text-danger" />}
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm">{String(e.payload.tool)}</p>
              <p className="truncate text-xs text-muted-fg">{String(e.payload.reason)}{e.payload.policy_id ? ` · policy ${String(e.payload.policy_id)}` : ""}</p>
            </div>
            <motion.span initial={{ scale: 2.4, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: -4, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}
              className={`rounded-md border-2 px-3 py-1 font-mono text-sm font-bold tracking-widest ${ok ? "border-accent text-accent" : "border-danger text-danger"}`}>
              {ok ? "ALLOW" : "DENY"}
            </motion.span>
          </motion.li>);
      })}
    </ul>
  );
}
