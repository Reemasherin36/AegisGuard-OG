import { lazy, Suspense, useState } from "react";
import Fallback3D from "../3d/Fallback3D";
import { canUse3D } from "../../lib/webgl";

const Journey = lazy(() => import("../3d/Journey"));

/** Fixed full-screen 3D scene; the camera flies through the pipeline as the page scrolls. */
export default function JourneyLayer() {
  const [on] = useState(canUse3D);
  return (
    <div aria-hidden className="fixed inset-0 z-0 bg-background">
      {on ? <Suspense fallback={<Fallback3D />}><Journey /></Suspense> : <Fallback3D />}
    </div>
  );
}
