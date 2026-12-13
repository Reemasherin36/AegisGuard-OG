/** Terminal-style viewer. The text is the model's own output, shown live as it streams in. */
export default function StreamingConfig({ text, writing, attempt }: { text: string; writing: boolean; attempt?: number }) {
  const lines = text.replace(/\n$/, "").split("\n");
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background/70">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="flex gap-1.5" aria-hidden><i className="h-2.5 w-2.5 rounded-full bg-danger" /><i className="h-2.5 w-2.5 rounded-full bg-warn" /><i className="h-2.5 w-2.5 rounded-full bg-accent" /></span>
        <span className="font-mono text-[11px] text-muted-fg">candidate-config.ios{attempt ? ` · attempt ${attempt + 1}` : ""}</span>
      </div>
      <pre className="min-h-28 overflow-x-auto p-3 font-mono text-xs leading-6" aria-live="off">
        {!text ? <span className="text-muted-fg">{writing ? "Waiting for the first words…" : "The drafted configuration appears here."}</span> :
          lines.map((l, i) => (
            <div key={i} className="flex gap-3"><span className="w-5 select-none text-right text-muted-fg">{i + 1}</span>
              <span className={/permit/.test(l) ? "text-accent" : /deny/.test(l) ? "text-danger" : ""}>{l}{writing && i === lines.length - 1 && <span className="animate-pulse text-accent">▍</span>}</span></div>))}
      </pre>
    </div>
  );
}
