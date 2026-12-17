import { Particles } from "@/components/ui/particles";

export default function Fallback3D() {
  return (
    <div aria-hidden className="absolute inset-0"
      style={{ background: "radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 60%)" }}>
      <Particles className="absolute inset-0" quantity={60} ease={80} color="#d4ff3a" refresh />
    </div>
  );
}
