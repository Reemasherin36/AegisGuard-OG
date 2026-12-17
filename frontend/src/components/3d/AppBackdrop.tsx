import { lazy, Suspense, useState } from "react";
import { canUse3D } from "../../lib/webgl";

const NetworkScene = lazy(() => import("./NetworkScene"));

/** Dim, slow 3D network behind the app pages so the product feels alive without distracting. */
export default function AppBackdrop() {
  const [on] = useState(canUse3D);
  if (!on) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 opacity-40">
      <Suspense fallback={null}><NetworkScene variant="ambient" /></Suspense>
    </div>
  );
}
