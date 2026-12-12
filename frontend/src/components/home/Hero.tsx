import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import Fallback3D from "../3d/Fallback3D";
import { canUse3D } from "../../lib/webgl";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";

const NetworkScene = lazy(() => import("../3d/NetworkScene"));
const LINES = ["Every change verified before it ships.", "The model proposes. The gateway decides.", "Every decision leaves a receipt."];


export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const [use3d] = useState(canUse3D);
  const [visible, setVisible] = useState(true);
  const [line, setLine] = useState(0);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    if (ref.current) io.observe(ref.current);
    const t = setInterval(() => setLine((l) => (l + 1) % LINES.length), 3500);
    return () => { io.disconnect(); clearInterval(t); };
  }, []);

  return (
    <section ref={ref} className="relative flex min-h-screen items-center justify-center overflow-hidden px-6">
      <div className="absolute inset-0">
        {use3d ? <Suspense fallback={<Fallback3D />}><NetworkScene active={visible} /></Suspense> : <Fallback3D />}
      </div>
      <div className="relative z-10 max-w-3xl text-center">
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
          className="font-mono text-4xl font-bold md:text-6xl">
          Network changes that are <AnimatedGradientText colorFrom="#22c55e" colorTo="#38bdf8" className="font-mono">verified</AnimatedGradientText> before they ship
        </motion.h1>
        <p key={line} className="mt-5 h-7 text-lg text-muted-fg">{LINES[line]}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/console"><ShimmerButton background="#15803d" shimmerColor="#bbf7d0" className="px-6 py-3 font-semibold">Open console</ShimmerButton></Link>
          <a href="#how" className="rounded-md border border-border bg-card/70 px-6 py-3">How it works</a>
        </div>
        <p className="mt-6 text-xs text-muted-fg">Runs on a simulation environment, never on real devices.</p>
      </div>
    </section>
  );
}
