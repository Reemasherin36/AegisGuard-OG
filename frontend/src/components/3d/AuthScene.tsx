import { lazy, Suspense, useState } from "react";
import Fallback3D from "./Fallback3D";
import { canUse3D } from "../../lib/webgl";

const NetworkScene = lazy(() => import("./NetworkScene"));

/** Calmer variant of the Home hero scene: fewer nodes, packets, shield, camera drift. */
export default function AuthScene({ pushIn = false }: { pushIn?: boolean }) {
  const [use3d] = useState(canUse3D);
  return (
    <div className="absolute inset-0">
      {use3d ? <Suspense fallback={<Fallback3D />}><NetworkScene variant="auth" pushIn={pushIn} /></Suspense> : <Fallback3D />}
    </div>
  );
}
