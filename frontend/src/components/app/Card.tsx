import type { ReactNode } from "react";

export default function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h2 className="mb-3 font-mono text-xs uppercase tracking-wider text-muted-fg">{title}</h2>
      {children}
    </section>
  );
}
