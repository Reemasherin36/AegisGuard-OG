import { useEffect } from "react";
import Lenis from "lenis";
import { Link } from "react-router-dom";
import Hero from "../components/home/Hero";
import { Footer, HowItWorks, Layers, LiveProtection, Problem, Results, TechStack, useEvalData } from "../components/home/Sections";
import ThemeToggle from "../components/app/ThemeToggle";

export default function Home() {
  const data = useEvalData();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis();
    let id = requestAnimationFrame(function raf(t) { lenis.raf(t); id = requestAnimationFrame(raf); });
    return () => { cancelAnimationFrame(id); lenis.destroy(); };
  }, []);
  return (
    <div>
      <div className="fixed top-4 right-4 z-20"><ThemeToggle /></div>
      <Hero /><Problem /><HowItWorks /><Layers /><LiveProtection data={data} /><Results data={data} /><TechStack />
      <div className="mb-10 text-center"><Link to="/login" className="rounded-md border border-border px-6 py-3 hover:bg-card">Sign in to the console</Link></div>
      <Footer />
    </div>
  );
}
