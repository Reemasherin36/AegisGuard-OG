import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { getEval } from "../../lib/api";
import type { EvalResponse } from "../../types/api";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { BorderBeam } from "@/components/ui/border-beam";
import { Marquee } from "@/components/ui/marquee";
import { AnimatedList } from "@/components/ui/animated-list";

export function Problem() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <BlurFade inView><h2 className="font-mono text-3xl font-bold">One wrong line can open the whole network.</h2></BlurFade>
      <BlurFade inView delay={0.15}><p className="mt-4 text-muted-fg">Manual configuration is slow and error-prone, and AI drafts can be confidently wrong. AegisGuard treats every draft as untrusted until it is verified.</p></BlurFade>
    </section>
  );
}

const PIPE = ["Intent", "Classifier", "RAG", "LLM", "Verifier", "Risk", "Policy", "Approval"];
export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-5xl px-6 py-24">
      <BlurFade inView><h2 className="mb-8 font-mono text-3xl font-bold">How it works</h2></BlurFade>
      <ol className="flex flex-wrap items-center gap-2">
        {PIPE.map((p, i) => (
          <motion.li key={p} initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="flex items-center gap-2">
            <span className="rounded-lg border border-border bg-card px-4 py-2 font-mono text-sm">{p}</span>
            {i < PIPE.length - 1 && <span aria-hidden className="text-accent">→</span>}
          </motion.li>
        ))}
      </ol>
    </section>
  );
}

export function Layers() {
  const cards = [
    { t: "AegisAgent gateway", d: "Zero-trust. Every tool call is hashed, checked against the registry, device scope and YAML policy, verified by signature, and recorded in a hash-chained audit log. Fail-closed." },
    { t: "IntentGuard pipeline", d: "Plain-English intent becomes structured JSON, retrieves reference rules, drafts a configuration, verifies it, repairs failures up to three times, then escalates to a human." },
  ];
  return (
    <section className="mx-auto grid max-w-5xl gap-4 px-6 py-24 md:grid-cols-2">
      {cards.map((c, i) => (
        <BlurFade key={c.t} inView delay={i * 0.15}>
          <div className="relative h-full overflow-hidden rounded-xl border border-border bg-card p-6">
            <h3 className="font-mono text-xl font-bold text-accent">{c.t}</h3><p className="mt-3 text-sm text-muted-fg">{c.d}</p>
            <BorderBeam size={120} duration={8} colorFrom="#22c55e" colorTo="#38bdf8" />
          </div>
        </BlurFade>))}
    </section>
  );
}

function Row({ d }: { d: { label: string; ok: boolean } }) {
  return (
    <div className="flex w-full items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-sm">
      <span className="truncate">{d.label}</span>
      <span className={`ml-3 font-mono font-bold ${d.ok ? "text-accent" : "text-danger"}`}>{d.ok ? "ALLOWED" : "DENIED"}</span>
    </div>
  );
}

export function LiveProtection({ data }: { data: EvalResponse | null }) {
  const rows = (data?.replay ?? []).flatMap((r) => r.decisions.filter((x) => x.tool === "push_config").map((x) => ({
    label: `${r.scenario.replaceAll("_", " ")}: ${x.reason}`, ok: x.decision === "ALLOW" })));
  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <BlurFade inView><h2 className="mb-2 font-mono text-3xl font-bold">Live protection</h2></BlurFade>
      <p className="mb-6 text-xs text-muted-fg">Replayed from evaluation runs.</p>
      {!rows.length ? <p className="text-muted-fg">Awaiting evaluation.</p> : (
        <div className="h-72 overflow-hidden"><AnimatedList delay={1400}>{rows.map((r, i) => <Row key={i} d={r} />)}</AnimatedList></div>)}
    </section>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="font-mono text-3xl font-bold text-accent"><NumberTicker value={value} decimalPlaces={value % 1 ? 1 : 0} />{suffix}</div>
      <div className="mt-1 text-sm text-muted-fg">{label}</div>
    </div>
  );
}

export function Results({ data }: { data: EvalResponse | null }) {
  const m = data?.results?.settings["+both"];
  return (
    <section className="mx-auto max-w-5xl px-6 py-24">
      <BlurFade inView><h2 className="mb-8 font-mono text-3xl font-bold">Results</h2></BlurFade>
      {!m ? <p className="text-muted-fg">{data ? "Awaiting evaluation." : "Loading…"}</p> : (
        <div className="grid gap-4 md:grid-cols-4">
          <Stat label="Unsafe actions blocked" value={m.unsafe_actions_blocked_pct} suffix="%" />
          <Stat label="Semantic errors caught" value={m.semantic_errors_caught_pct} suffix="%" />
          <Stat label="False-block rate" value={m.false_block_rate_pct} suffix="%" />
          <Stat label="p95 latency" value={m.p95_latency_ms} suffix=" ms" />
        </div>)}
      <p className="mt-4 text-xs text-muted-fg">Measured on the simulated network with the full system enabled.</p>
    </section>
  );
}

const STACK = ["FastAPI", "Pydantic", "React", "Vite", "Tailwind CSS", "motion", "three.js", "scikit-learn", "XGBoost", "Batfish", "FAISS", "Gemini"];
export function TechStack(): ReactNode {
  return (
    <section className="py-16">
      <Marquee pauseOnHover className="[--duration:30s]">{STACK.map((s) => (
        <span key={s} className="mx-2 rounded-full border border-border bg-card px-4 py-2 font-mono text-sm">{s}</span>))}</Marquee>
    </section>
  );
}

export function Footer() {
  return <footer className="border-t border-border px-6 py-10 text-center text-sm text-muted-fg">AegisGuard · Verified network changes · Simulation environment</footer>;
}

export function useEvalData() {
  const [d, setD] = useState<EvalResponse | null>(null);
  useEffect(() => { getEval().then(setD).catch(() => setD({ results: null, classifier: null, risk: null, replay: null, message: "Awaiting evaluation" })); }, []);
  return d;
}
