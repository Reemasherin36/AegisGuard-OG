import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { EdgeLines, NodeField, PacketField, ShieldShell, glow, makeCluster, usePalette } from "./parts";

type Variant = "auth" | "ambient";

function CameraRig({ pushIn }: { pushIn: boolean }) {
  const { camera, pointer } = useThree();
  useFrame((_, dt) => {
    const target = pushIn ? 1.5 : 11;
    camera.position.z += (target - camera.position.z) * Math.min(1, dt * 2.6);
    camera.position.x += (pointer.x * 1.4 - camera.position.x) * Math.min(1, dt * 1.5);
    camera.position.y += (pointer.y * 0.9 - camera.position.y) * Math.min(1, dt * 1.5);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

function World({ variant }: { variant: Variant }) {
  const pal = usePalette(), group = useRef<THREE.Group>(null);
  const a = useMemo(() => makeCluster([0, 0, 0], variant === "auth" ? 46 : 30, 5.2, 5), [variant]);
  const b = useMemo(() => makeCluster([9, 1.5, -5], 16, 3, 9), []);
  useFrame(({ clock }) => { if (group.current) group.current.rotation.y = clock.elapsedTime * 0.07; });
  return (
    <>
      <color attach="background" args={[pal.bg]} />
      <fog attach="fog" args={[pal.bg, 9, 34]} />
      <group ref={group}>
        <ShieldShell radius={6.4} color={pal.accent} opacity={0.2} />
        <ShieldShell radius={3.0} color={pal.deny} speed={-0.22} opacity={0.22} detail={1} />
        <EdgeLines nodes={a.nodes} edges={a.edges} color={pal.line} opacity={0.75} />
        <NodeField nodes={a.nodes} color={glow(pal.node, 1.4)} size={0.1} hubSize={0.42} />
        <PacketField nodes={a.nodes} edges={a.edges} color={glow(pal.accent, 3)} speed={0.3} />
        <EdgeLines nodes={b.nodes} edges={b.edges} color={pal.line} opacity={0.6} />
        <NodeField nodes={b.nodes} color={glow(pal.node, 1.4)} size={0.08} hubSize={0.25} />
        <PacketField nodes={b.nodes} edges={b.edges} color={glow(pal.accent, 3)} speed={0.25} size={0.06} />
      </group>
      <Sparkles count={160} scale={[26, 16, 26]} size={2} speed={0.25} color={pal.accent} opacity={0.5} />
    </>
  );
}

export default function NetworkScene({ variant = "auth", active = true, pushIn = false }: { variant?: Variant; active?: boolean; pushIn?: boolean }) {
  const pal = usePalette();
  return (
    <Canvas dpr={variant === "ambient" ? 1 : [1, 1.75]} frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, 11], fov: 55 }} gl={{ antialias: false }}>
      <World variant={variant} />
      <CameraRig pushIn={pushIn} />
      {pal.dark && variant === "auth" && <EffectComposer multisampling={0}><Bloom mipmapBlur intensity={1.1} luminanceThreshold={0.35} luminanceSmoothing={0.2} /></EffectComposer>}
    </Canvas>
  );
}
