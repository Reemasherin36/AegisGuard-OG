export function canUse3D(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.innerWidth < 768) return false;
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
}
