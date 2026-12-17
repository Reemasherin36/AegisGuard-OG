import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import type { TraceEvent } from "../../types/api";

const STEPS = [["classifier", "Classify"], ["intent", "Parse"], ["rag", "Retrieve"], ["verification", "Draft + verify"], ["risk", "Risk"], ["gateway", "Gateway"], ["outcome", "Outcome"]] as const;
type S = "idle" | "active" | "ok" | "fail";

function stateOf(events: TraceEvent[], key: string, busy: boolean, prevDone: boolean): S {
  const hits = events.filter((e) => e.step === key);
  if (hits.length) return key === "gateway" ? (hits.some((h) => h.status === "fail") ? "fail" : "ok") : hits[hits.length - 1].status === "fail" ? "fail" : "ok";
  return busy && prevDone ? "active" : "idle";
}

export default function PipelineBar({ events, busy }: { events: TraceEvent[]; busy: boolean }) {
  let prev = true;
  const states = STEPS.map(([k]) => { const s = stateOf(events, k, busy, prev); prev = s === "ok" || s === "fail"; return s; });
  return (
    <ol className="glass flex items-center rounded-2xl px-4 py-5" aria-label="Pipeline progress">
      {STEPS.map(([k, label], i) => (
        <li key={k} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-2">
            <motion.span animate={states[i] === "active" ? { scale: [1, 1.15, 1] } : { scale: 1 }} transition={{ repeat: Infinity, duration: 1.2 }}
              className={`relative flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold ${
                states[i] === "ok" ? "border-accent bg-accent text-on-accent" : states[i] === "fail" ? "border-danger bg-danger text-background"
                : states[i] === "active" ? "border-accent text-accent" : "border-border text-muted-fg"}`}>
              {states[i] === "ok" ? <Check size={16} /> : states[i] === "fail" ? <X size={16} /> : i + 1}
              {states[i] === "active" && <span className="absolute inset-0 animate-ping rounded-full border border-accent" />}
            </motion.span>
            <span className="hidden text-[11px] text-muted-fg sm:block">{label}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div className="relative mx-2 mb-5 h-px flex-1 bg-border sm:mb-6">
              <motion.div className={`absolute inset-y-0 left-0 ${states[i] === "fail" ? "bg-danger" : "bg-accent"}`}
                initial={false} animate={{ width: states[i] === "ok" || states[i] === "fail" ? "100%" : "0%" }} transition={{ duration: 0.5 }} />
            </div>)}
        </li>
      ))}
    </ol>
  );
}
