import type { ReactNode } from "react";

export default function Card({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="glass rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-fg">{title}</h2>{right}
      </div>
      {children}
    </section>
  );
}
