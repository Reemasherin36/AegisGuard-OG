import { useEffect } from "react";
import Lenis from "lenis";
import JourneyLayer from "../components/home/JourneyLayer";
import Nav from "../components/home/Nav";
import Hero from "../components/home/Hero";
import { About, Closing, Footer, HowItWorks, Layers, LiveProtection, Problem, Results, useEvalData } from "../components/home/Sections";

export default function Home() {
  const data = useEvalData();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09 });
    let id = requestAnimationFrame(function raf(t) { lenis.raf(t); id = requestAnimationFrame(raf); });
    return () => { cancelAnimationFrame(id); lenis.destroy(); };
  }, []);
  return (
    <div className="relative">
      <JourneyLayer />
      <div className="relative z-10">
        <Nav /><Hero /><Problem /><HowItWorks /><Layers /><LiveProtection data={data} /><Results data={data} /><About /><Closing /><Footer />
      </div>
    </div>
  );
}
