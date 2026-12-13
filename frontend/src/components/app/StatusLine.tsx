import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles } from "lucide-react";

/** Live status like a chat assistant: "Gemini is writing the configuration…" with an elapsed timer. */
export default function StatusLine({ busy, message }: { busy: boolean; message: string }) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!busy) return;
    setSec(0);
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [busy]);
  return (
    <AnimatePresence>
      {busy && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" aria-live="polite"
          className="glass relative overflow-hidden rounded-2xl px-5 py-4">
          <div className="flex items-center gap-3">
            <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 3, ease: "linear" }} className="text-accent"><Sparkles size={18} /></motion.span>
            <AnimatePresence mode="wait">
              <motion.span key={message} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.18 }} className="text-sm font-medium">{message}</motion.span>
            </AnimatePresence>
            <span className="ml-auto font-mono text-xs text-muted-fg">{sec}s</span>
          </div>
          <motion.div aria-hidden className="absolute bottom-0 left-0 h-0.5 w-1/3 bg-accent" animate={{ x: ["-100%", "300%"] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
