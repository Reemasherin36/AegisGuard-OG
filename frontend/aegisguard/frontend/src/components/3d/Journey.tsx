import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { STAGES } from "../../lib/stages";
import { EdgeLines, NodeField, PacketField, ShieldShell, glow, makeCluster, usePalette, type Palette, type V3 } from "./parts";

const station = (i: number): V3 => [Math.sin(i * 0.9) * 2.4, Math.cos(i * 0.7) * 1.3, -16 - i * 9];
const GATE = 6;
const END_Z = -108;

/** Camera keyframes: [scroll progress, camera position]. Timed to the page sections on Home. */
const KEYS: [number, V3][] = [
  [0, [0, 1.4, 17]], [0.1, [3.2, 1, 9]], [0.2, [0, 0.4, -4]],
  ...STAGES.map((_, i): [number, V3] => { const s = station(i); return [0.26 + i * 0.04, [s[0] + (i % 2 ? -2 : 2), s[1] + 0.6, s[2] + 5]]; }),
  [0.66, [0, 0.5, -84]], [0.8, [0, 1.2, -98]], [1, [0, 0, END_Z - 4]],
];

function Rig() {
  const { camera, pointer } = useThree();
  const curve = useMemo(() => new THREE.CatmullRomCurve3(KEYS.map(([, p]) => new THREE.Vector3(...p)), false, "catmullrom", 0.4), []);
  const sp = useRef(0), look = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    sp.current = THREE.MathUtils.damp(sp.current, Math.min(1, Math.max(0, window.scrollY / max)), 3.5, dt);
    const p = sp.current;
    let i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
    const u = THREE.MathUtils.clamp((p - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]), 0, 1);
    const k = (i + u) / (KEYS.length - 1);
    camera.position.copy(curve.getPoint(k));
    curve.getPoint(Math.min(1, k + 0.045), look);
    camera.position.x += pointer.x * 0.5; camera.position.y += pointer.y * 0.3;
    camera.lookAt(look);
  });
  return null;
}

function Station({ i, pal }: { i: number; pal: Palette }) {
  const pos = station(i), ring = useRef<THREE.Mesh>(null), label = useRef<HTMLDivElement>(null);
  const { camera } = useThree();
  const v = useMemo(() => new THREE.Vector3(...pos), [pos]);
  useFrame(({ clock }) => {
    if (ring.current) ring.current.rotation.z = clock.elapsedTime * 0.4 * (i % 2 ? -1 : 1);
    if (label.current) label.current.style.opacity = String(THREE.MathUtils.clamp(1 - (camera.position.distanceTo(v) - 7) / 9, 0, 1));
  });
  const col = i === GATE ? pal.deny : pal.accent;
  return (
    <group position={pos}>
      <mesh ref={ring} rotation={[0.35, 0.2, 0]}><torusGeometry args={[1.5, 0.045, 10, 64]} /><meshBasicMaterial color={glow(col)} toneMapped={false} /></mesh>
      <mesh><sphereGeometry args={[0.32, 20, 20]} /><meshBasicMaterial color={glow(col, 2.6)} toneMapped={false} /></mesh>
      <Html center position={[0, 2.1, 0]} style={{ pointerEvents: "none" }}>
        <div ref={label} style={{ opacity: 0, fontFamily: "var(--font-mono)", fontSize: 12, letterSpacing: "0.12em", color: col, whiteSpace: "nowrap", textTransform: "uppercase" }}>
          {String(i + 1).padStart(2, "0")} · {STAGES[i]}
        </div>
      </Html>
    </group>
  );
}

function Backbone({ curve, pal }: { curve: THREE.CatmullRomCurve3; pal: Palette }) {
  const pts = useMemo(() => curve.getPoints(220), [curve]);
  const good = useRef<THREE.InstancedMesh>(null), rogue = useRef<THREE.Mesh>(null), d = useMemo(() => new THREE.Object3D(), []);
  const tGate = 0.07 + (GATE / (STAGES.length - 1)) * 0.86;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (good.current) {
      for (let n = 0; n < 14; n++) { curve.getPoint((t * 0.05 + n / 14) % 1, d.position); d.updateMatrix(); good.current.setMatrixAt(n, d.matrix); }
      good.current.instanceMatrix.needsUpdate = true;
    }
    if (rogue.current) {
      const cyc = (t * 0.06) % 1.25, run = Math.min(cyc / 0.9, 1) * tGate;       // red packet runs to the gateway, then is blocked
      curve.getPoint(run, rogue.current.position);
      const blocked = cyc > 0.9, f = blocked ? Math.max(0, 1 - (cyc - 0.9) / 0.35) : 1;
      rogue.current.scale.setScalar(blocked ? 1 + (1 - f) * 5 : 1); (rogue.current.material as THREE.MeshBasicMaterial).opacity = f;
    }
  });
  return (
    <>
      <Line points={pts} color={pal.accent} lineWidth={1.2} transparent opacity={0.55} />
      <instancedMesh ref={good} args={[undefined, undefined, 14]}><sphereGeometry args={[0.11, 10, 10]} /><meshBasicMaterial color={glow(pal.accent, 3)} toneMapped={false} /></instancedMesh>
      <mesh ref={rogue}><sphereGeometry args={[0.2, 14, 14]} /><meshBasicMaterial color={glow(pal.deny, 3)} transparent toneMapped={false} /></mesh>
    </>
  );
}

function World({ pal }: { pal: Palette }) {
  const core = useMemo(() => makeCluster([0, 0, -2], 34, 7, 3), []);
  const sats = useMemo(() => STAGES.map((_, i) => makeCluster(station(i), 9, 4.2, 20 + i)), []);
  const all = useMemo(() => {
    const nodes: V3[] = [], edges: [number, number][] = [];
    sats.forEach((c) => { const o = nodes.length; nodes.push(...c.nodes); c.edges.forEach(([a, b]) => edges.push([a + o, b + o])); });
    return { nodes, edges };
  }, [sats]);
  const backbone = useMemo(() => new THREE.CatmullRomCurve3([[0, 0, 4] as V3, ...STAGES.map((_, i) => station(i)), [0, 0, END_Z] as V3].map((p) => new THREE.Vector3(...p))), []);
  return (
    <>
      <color attach="background" args={[pal.bg]} />
      <fog attach="fog" args={[pal.bg, 14, 70]} />
      <ShieldShell radius={8.5} color={pal.accent} opacity={0.22} />
      <EdgeLines nodes={core.nodes} edges={core.edges} color={pal.line} opacity={0.7} />
      <NodeField nodes={core.nodes} color={glow(pal.node, 1.4)} size={0.1} hubSize={0.4} />
      <PacketField nodes={core.nodes} edges={core.edges} color={glow(pal.accent, 3)} speed={0.28} />
      <EdgeLines nodes={all.nodes} edges={all.edges} color={pal.line} opacity={0.6} />
      <NodeField nodes={all.nodes} color={glow(pal.node, 1.4)} size={0.09} hubSize={0.09} />
      <PacketField nodes={all.nodes} edges={all.edges} color={glow(pal.accent, 3)} speed={0.22} size={0.06} />
      <Backbone curve={backbone} pal={pal} />
      {STAGES.map((_, i) => <Station key={i} i={i} pal={pal} />)}
      <group position={[0, 0, END_Z]}><ShieldShell radius={7} color={pal.accent} speed={0.12} opacity={0.35} /><ShieldShell radius={3.6} color={pal.deny} speed={-0.2} opacity={0.4} detail={1} /></group>
      <Sparkles count={260} scale={[40, 24, 130]} position={[0, 0, -50]} size={2.2} speed={0.25} color={pal.accent} opacity={0.5} />
    </>
  );
}

export default function Journey({ active = true }: { active?: boolean }) {
  const pal = usePalette();
  return (
    <Canvas dpr={[1, 1.75]} frameloop={active ? "always" : "never"} camera={{ position: [0, 1.4, 17], fov: 55, near: 0.1, far: 200 }}
      gl={{ antialias: false, powerPreference: "high-performance" }}>
      <World pal={pal} />
      <Rig />
      {pal.dark && <EffectComposer multisampling={0}><Bloom mipmapBlur intensity={1.15} luminanceThreshold={0.35} luminanceSmoothing={0.2} /></EffectComposer>}
    </Canvas>
  );
}
