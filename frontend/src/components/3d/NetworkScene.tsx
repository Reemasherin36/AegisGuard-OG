import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, Stars } from "@react-three/drei";
import * as THREE from "three";

type Vec = [number, number, number];
const CORE: Vec = [0, 0, 0];
const FULL: { name: string; pos: Vec }[] = [
  { name: "as2core1", pos: CORE }, { name: "as2dist1", pos: [-2.6, 1.2, 0.5] },
  { name: "as2dept1", pos: [2.6, 1.0, -0.4] }, { name: "host1", pos: [-3.6, -1.4, 1] },
  { name: "host2", pos: [3.8, -1.2, 0.6] }, { name: "as2border1", pos: [0, -2.4, -1] },
];
const EDGES: [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 4], [0, 5], [1, 5]];

function Packet({ a, b, offset }: { a: Vec; b: Vec; offset: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = ((clock.elapsedTime * 0.35 + offset) % 1);
    ref.current?.position.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  });
  return <mesh ref={ref}><sphereGeometry args={[0.06, 8, 8]} /><meshBasicMaterial color="#22c55e" /></mesh>;
}

function Shield() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.elapsedTime * 0.2;
    ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.6) * 0.06);
  });
  return (
    <mesh ref={ref}><icosahedronGeometry args={[1.3, 1]} />
      <meshBasicMaterial color="#22c55e" wireframe transparent opacity={0.35} /></mesh>
  );
}

function CameraRig({ pushIn }: { pushIn: boolean }) {
  const { camera } = useThree();
  useFrame((_, dt) => {
    const target = pushIn ? 2.2 : 7.5;
    camera.position.z += (target - camera.position.z) * Math.min(1, dt * 3);
  });
  return null;
}

function World({ variant }: { variant: "hero" | "auth" }) {
  const group = useRef<THREE.Group>(null);
  const nodes = useMemo(() => (variant === "auth" ? FULL.slice(0, 4) : FULL), [variant]);
  const edges = useMemo(() => EDGES.filter(([a, b]) => a < nodes.length && b < nodes.length), [nodes]);
  useFrame(({ pointer, clock }) => {
    if (!group.current) return;
    group.current.rotation.y = clock.elapsedTime * 0.08 + pointer.x * 0.25;
    group.current.rotation.x = pointer.y * -0.12;
  });
  return (
    <group ref={group}>
      <Shield />
      {nodes.map((n, i) => (
        <mesh key={n.name} position={n.pos}>
          <sphereGeometry args={[i === 0 ? 0.28 : 0.18, 24, 24]} />
          <meshBasicMaterial color={i === 0 ? "#22c55e" : "#94a3b8"} />
          {variant === "hero" && i < 3 && (
            <Html distanceFactor={9} center position={[0, 0.5, 0]}>
              <span style={{ fontFamily: "monospace", fontSize: 11, color: "#cbd5e1", whiteSpace: "nowrap" }}>{n.name}</span>
            </Html>)}
        </mesh>
      ))}
      {edges.map(([a, b], i) => (
        <group key={i}>
          <Line points={[nodes[a].pos, nodes[b].pos]} color="#475569" lineWidth={1} />
          <Packet a={nodes[a].pos} b={nodes[b].pos} offset={i * 0.17} />
        </group>
      ))}
      <Stars radius={20} depth={20} count={variant === "hero" ? 800 : 300} factor={2} fade />
    </group>
  );
}

export default function NetworkScene({ variant = "hero", active = true, pushIn = false }: { variant?: "hero" | "auth"; active?: boolean; pushIn?: boolean }) {
  return (
    <Canvas dpr={[1, 2]} frameloop={active ? "always" : "never"} camera={{ position: [0, 0, 7.5], fov: 50 }}
      gl={{ antialias: true, alpha: true }}>
      <CameraRig pushIn={pushIn} />
      <World variant={variant} />
    </Canvas>
  );
}
