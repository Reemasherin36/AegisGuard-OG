import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { getEval } from "../../lib/api";
import type { EvalResponse } from "../../types/api";
import { STAGES, STAGE_INFO } from "../../lib/stages";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { BorderBeam } from "@/components/ui/border-beam";
import { Marquee } from "@/components/ui/marquee";
import { AnimatedList } from "@/components/ui/animated-list";

const wrap = "mx-auto w-full max-w-6xl px-6";
const h2 = "display text-4xl font-extrabold md:text-6xl";

export function Problem() {
  return (
    <section className={`${wrap} flex min-h-screen items-center`}>
      <BlurFade inView className="glass max-w-xl rounded-3xl p-8 md:p-10">
        <p className="mb-3 font-mono text-xs uppercase tracking-widest text-danger">The risk</p>
        <h2 className={h2}>One wrong line can open the whole network.</h2>
        <p className="mt-5 text-muted-fg">Manual configuration is slow and error-prone, and AI drafts can be confidently wrong. The red packet in the scene is the kind of change AegisGuard stops at the gateway.</p>
      </BlurFade>
    </section>
  );
}

export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 60%", "end 40%"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setI(Math.min(STAGES.length - 1, Math.max(0, Math.floor(v * STAGES.length)))));
  return (
    <section id="how" ref={ref} className="min-h-[260vh]">
      <div className={`${wrap} sticky top-0 flex h-screen items-center justify-end`}>
        <div className="glass relative w-full max-w-md overflow-hidden rounded-3xl p-8">
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-muted-fg">Stage {String(i + 1).padStart(2, "0")} / {String(STAGES.length).padStart(2, "0")}</p>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.25 }}>
              <h2 className={`display text-4xl font-extrabold ${i === 6 ? "text-danger" : "text-accent"}`}>{STAGES[i]}</h2>
              <p className="mt-3 text-muted-fg">{STAGE_INFO[i]}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 flex gap-1.5">{STAGES.map((_, k) => <span key={k} className={`h-1 flex-1 rounded-full ${k <= i ? "bg-accent" : "bg-border"}`} />)}</div>
        </div>
      </div>
    </section>
  );
}

export function Layers() {
  const cards = [
    { t: "AegisAgent gateway", tag: "Layer 1 · outer", d: "Zero-trust. Every tool call is hashed, checked against the registry, device scope and YAML policy, verified by signature and recorded in a hash-chained audit log. Fail-closed." },
    { t: "IntentGuard pipeline", tag: "Layer 2 · inner", d: "Plain English becomes structured intent, retrieves reference rules, drafts a configuration, verifies it, repairs failures up to three times, then escalates to a human." },
  ];
  return (
    <section id="layers" className={`${wrap} flex min-h-screen flex-col justify-center`}>
      <BlurFade inView><h2 className={`${h2} mb-10`}>Two layers. Neither trusts the model.</h2></BlurFade>
      <div className="grid gap-5 md:grid-cols-2">
        {cards.map((c, k) => (
          <BlurFade key={c.t} inView delay={0.12 * k}>
            <div className="glass relative h-full overflow-hidden rounded-3xl p-8">
              <p className="font-mono text-xs uppercase tracking-widest text-muted-fg">{c.tag}</p>
              <h3 className="display mt-2 text-3xl font-bold">{c.t}</h3><p className="mt-3 text-muted-fg">{c.d}</p>
              <BorderBeam size={140} duration={9} colorFrom="#d4ff3a" colorTo="#ff5c3a" />
            </div>
          </BlurFade>))}
      </div>
    </section>
  );
}

function Row({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="glass flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm">
      <span className="truncate">{label}</span>
      <span className={`ml-3 font-mono text-xs font-semibold tracking-wider ${ok ? "text-accent" : "text-danger"}`}>{ok ? "ALLOWED" : "DENIED"}</span>
    </div>
  );
}

export function LiveProtection({ data }: { data: EvalResponse | null }) {
  const rows = (data?.replay ?? []).flatMap((r) => r.decisions.filter((x) => x.tool === "push_config").map((x) => ({
    label: `${r.scenario.replaceAll("_", " ")} · ${x.reason}`, ok: x.decision === "ALLOW" })));
  return (
    <section className={`${wrap} flex min-h-screen items-center`}>
      <div className="grid w-full items-center gap-10 md:grid-cols-2">
        <BlurFade inView>
          <h2 className={h2}>Every request, a decision.</h2>
          <p className="mt-4 text-muted-fg">Replayed from evaluation runs, not live traffic. Each decision is also written to the hash-chained audit log.</p>
        </BlurFade>
        {!rows.length ? <p className="text-muted-fg">Awaiting evaluation.</p> : <div className="h-80 overflow-hidden"><AnimatedList delay={1400}>{rows.map((r, k) => <Row key={k} {...r} />)}</AnimatedList></div>}
      </div>
    </section>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div className="glass rounded-2xl p-6">
      <div className="display text-5xl font-extrabold text-accent"><NumberTicker value={value} decimalPlaces={value % 1 ? 1 : 0} />{suffix}</div>
      <div className="mt-2 text-sm text-muted-fg">{label}</div>
    </div>
  );
}

export function Results({ data }: { data: EvalResponse | null }) {
  const m = data?.results?.settings["+both"];
  return (
    <section id="results" className={`${wrap} flex min-h-[80vh] flex-col justify-center`}>
      <BlurFade inView><h2 className={`${h2} mb-10`}>Measured, not claimed.</h2></BlurFade>
      {!m ? <p className="text-muted-fg">{data ? "Awaiting evaluation." : "Loading…"}</p> : (
        <div className="grid gap-4 md:grid-cols-4">
          <Stat label="Unsafe actions blocked" value={m.unsafe_actions_blocked_pct} suffix="%" />
          <Stat label="Semantic errors caught" value={m.semantic_errors_caught_pct} suffix="%" />
          <Stat label="False-block rate" value={m.false_block_rate_pct} suffix="%" />
          <Stat label="p95 latency" value={m.p95_latency_ms} suffix=" ms" />
        </div>)}
      <p className="mt-4 text-xs text-muted-fg">Full system enabled, on the simulated network, mock model.</p>
    </section>
  );
}

export function About() {
  return (
    <section id="about" className={`${wrap} flex min-h-screen items-center`}>
      <div className="grid gap-10 md:grid-cols-2">
        <BlurFade inView><h2 className={h2}>About AegisGuard</h2>
          <p className="mt-5 text-muted-fg">A two-layer, neuro-symbolic safety framework around an LLM copilot for verified network configuration. The model only proposes; deterministic code verifies, signs and enforces.</p></BlurFade>
        <BlurFade inView delay={0.15}>
          <div className="glass rounded-3xl p-8"><h3 className="display mb-3 text-2xl font-bold">Honest limits</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted-fg">
              <li>Runs on a simulated network (Batfish example snapshot). It never controls real devices.</li>
              <li>The unsafe training configurations are fault-injected copies of real ones.</li>
              <li>The rule-based verifier is the stand-in when Batfish is not running.</li>
            </ul></div>
        </BlurFade>
      </div>
    </section>
  );
}

const STACK = ["FastAPI", "Pydantic", "React", "Vite", "Tailwind", "motion", "three.js", "scikit-learn", "XGBoost", "Batfish", "FAISS", "Gemini"];
export function Closing() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center gap-8 text-center">
      <h2 className={`${h2} max-w-3xl px-6`}>Ship network changes you can defend.</h2>
      <div className="flex gap-4">
        <Link to="/login" className="rounded-full bg-accent px-8 py-3.5 font-semibold text-on-accent">Sign in</Link>
        <Link to="/signup" className="glass rounded-full px-8 py-3.5 font-medium">Request access</Link>
      </div>
      <Marquee pauseOnHover className="mt-10 [--duration:35s]">{STACK.map((s) => <span key={s} className="glass mx-2 rounded-full px-5 py-2 font-mono text-sm">{s}</span>)}</Marquee>
    </section>
  );
}

export function Footer() {
  return <footer className="px-6 py-8 text-center text-sm text-muted-fg">AegisGuard · Verified network changes · Simulation environment</footer>;
}

export function useEvalData() {
  const [d, setD] = useState<EvalResponse | null>(null);
  useEffect(() => { getEval().then(setD).catch(() => setD({ results: null, classifier: null, risk: null, replay: null, message: "Awaiting evaluation" })); }, []);
  return d;
}
