import { Check, X } from "lucide-react";

export interface CheckRow { name: string; passed: boolean; detail: string }

export default function ChecksPanel({ checks }: { checks: CheckRow[] }) {
  return (
    <ul className="space-y-1 text-sm">
      {checks.map((c) => (
        <li key={c.name} className="flex items-start gap-2">
          {c.passed ? <Check size={16} className="mt-0.5 text-accent" aria-label="passed" />
                    : <X size={16} className="mt-0.5 text-danger" aria-label="failed" />}
          <span><span className="font-mono">{c.name}</span> <span className="text-muted-fg">{c.detail}</span></span>
        </li>
      ))}
    </ul>
  );
}
