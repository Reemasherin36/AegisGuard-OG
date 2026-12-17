import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ShimmerButton } from "@/components/ui/shimmer-button";

export default function Hero() {
  return (
    <section id="top" className="flex min-h-screen items-center px-6 pt-24">
      <div className="mx-auto w-full max-w-6xl">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 font-mono text-xs uppercase tracking-widest text-muted-fg backdrop-blur">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-accent" /> Simulation environment
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="display max-w-4xl text-6xl leading-[0.95] font-extrabold md:text-8xl">
          AI proposes.<br /><span className="text-accent">AegisGuard</span> decides.
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }}
          className="mt-8 max-w-xl text-lg text-muted-fg">
          Every network change a language model drafts is verified, policy-checked and signed before it can touch the network. Scroll to fly through the pipeline.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-10 flex flex-wrap items-center gap-4">
          <Link to="/console"><ShimmerButton background="var(--accent)" shimmerColor="#ffffff" className="px-8 py-3.5 font-semibold text-on-accent">Open console</ShimmerButton></Link>
          <a href="#how" className="glass rounded-full px-8 py-3.5 text-sm font-medium hover:bg-muted">How it works</a>
        </motion.div>
      </div>
      <div aria-hidden className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-muted-fg">
        scroll<motion.span animate={{ scaleY: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.8 }} className="block h-10 w-px origin-top bg-accent" />
      </div>
    </section>
  );
}
