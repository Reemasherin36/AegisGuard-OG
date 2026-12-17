import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "../../lib/theme";

export interface Palette { bg: string; accent: string; node: string; line: string; deny: string; dark: boolean }
const DARK: Palette = { bg: "#0b0a09", accent: "#d4ff3a", node: "#cfc8bc", line: "#4a443d", deny: "#ff5c3a", dark: true };
const LIGHT: Palette = { bg: "#f3eee5", accent: "#4a6300", node: "#2a2520", line: "#a89f90", deny: "#c8391b", dark: false };
export const usePalette = (): Palette => useTheme((s) => (s.theme === "dark" ? DARK : LIGHT));
export const glow = (hex: string, k = 2.2) => new THREE.Color(hex).multiplyScalar(k);

export type V3 = [number, number, number];
export type Edge = [number, number];

export function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Node 0 is the hub; satellites are scattered in a sphere and linked to near neighbours and the hub. */
export function makeCluster(center: V3, count: number, radius: number, seed: number) {
  const r = rng(seed);
  const nodes: V3[] = [center];
  for (let i = 0; i < count; i++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, rad = radius * (0.35 + 0.65 * Math.cbrt(r()));
    const s = Math.sqrt(1 - u * u);
    nodes.push([center[0] + rad * s * Math.cos(th), center[1] + rad * u * 0.8, center[2] + rad * s * Math.sin(th)]);
  }
  const seen = new Set<string>(), edges: Edge[] = [];
  const add = (a: number, b: number) => { const k = a < b ? `${a}-${b}` : `${b}-${a}`; if (a !== b && !seen.has(k)) { seen.add(k); edges.push([a, b]); } };
  for (let i = 1; i < nodes.length; i++) {
    if (r() < 0.35) add(i, 0);
    nodes.map((n, j) => ({ j, d: j === i ? 1e9 : Math.hypot(n[0] - nodes[i][0], n[1] - nodes[i][1], n[2] - nodes[i][2]) }))
      .sort((a, b) => a.d - b.d).slice(0, 2).forEach((o) => add(i, o.j));
  }
  return { nodes, edges };
}

export function EdgeLines({ nodes, edges, color, opacity = 0.5 }: { nodes: V3[]; edges: Edge[]; color: string; opacity?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), arr = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], i) => { arr.set(nodes[a], i * 6); arr.set(nodes[b], i * 6 + 3); });
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [nodes, edges]);
  return <lineSegments geometry={geo}><lineBasicMaterial color={color} transparent opacity={opacity} /></lineSegments>;
}

export function NodeField({ nodes, color, size = 0.12, hubSize = 0.3 }: { nodes: V3[]; color: THREE.ColorRepresentation; size?: number; hubSize?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const d = new THREE.Object3D();
    nodes.forEach((p, i) => { d.position.set(...p); d.scale.setScalar(i === 0 ? hubSize / size : 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.instanceMatrix.needsUpdate = true;
  }, [nodes, size, hubSize]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, nodes.length]}>
      <sphereGeometry args={[size, 14, 14]} /><meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  );
}

export function PacketField({ nodes, edges, color, size = 0.07, speed = 0.3 }: { nodes: V3[]; edges: Edge[]; color: THREE.ColorRepresentation; size?: number; speed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const d = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const m = ref.current; if (!m) return;
    edges.forEach(([a, b], i) => {
      const t = (clock.elapsedTime * speed + i * 0.377) % 1, u = i % 2 ? 1 - t : t;
      d.position.set(nodes[a][0] + (nodes[b][0] - nodes[a][0]) * u, nodes[a][1] + (nodes[b][1] - nodes[a][1]) * u, nodes[a][2] + (nodes[b][2] - nodes[a][2]) * u);
      d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, edges.length]}>
      <sphereGeometry args={[size, 8, 8]} /><meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  );
}

export function ShieldShell({ radius, color, speed = 0.15, opacity = 0.28, detail = 2 }: { radius: number; color: string; speed?: number; opacity?: number; detail?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.elapsedTime * speed; ref.current.rotation.x = clock.elapsedTime * speed * 0.5;
    ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.4 + radius) * 0.025);
  });
  return <mesh ref={ref}><icosahedronGeometry args={[radius, detail]} /><meshBasicMaterial color={color} wireframe transparent opacity={opacity} toneMapped={false} /></mesh>;
}
