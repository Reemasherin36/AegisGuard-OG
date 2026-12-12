import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Shield } from "lucide-react";
import AuthScene from "../3d/AuthScene";
import { WordRotate } from "@/components/ui/word-rotate";

export default function AuthLayout({ title, children, pushIn = false }: { title: string; children: ReactNode; pushIn?: boolean }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <AuthScene pushIn={pushIn} />
      <motion.div animate={{ opacity: pushIn ? 0 : 1, scale: pushIn ? 1.08 : 1 }} transition={{ duration: 0.7 }}
        className="relative z-10 w-full max-w-md">
        <Link to="/" className="mb-3 flex items-center justify-center gap-2 font-mono text-xl font-bold">
          <Shield className="text-accent" /> AegisGuard
        </Link>
        <WordRotate className="mb-5 text-center text-sm text-muted-fg" words={["Every change verified.", "The model proposes. The gateway decides.", "Every decision leaves a receipt."]} />
        <div className="rounded-2xl border border-border bg-card/70 p-6 shadow-xl backdrop-blur-md">
          <h1 className="mb-4 font-mono text-xl font-bold">{title}</h1>
          {children}
        </div>
      </motion.div>
    </div>
  );
}
