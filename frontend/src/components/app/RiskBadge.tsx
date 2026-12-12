const color: Record<string, string> = {
  low: "text-accent border-accent", medium: "text-yellow-500 border-yellow-500", high: "text-danger border-danger",
};
export default function RiskBadge({ level, score }: { level: string; score: number }) {
  return (
    <span className={`inline-block rounded-full border px-3 py-1 font-mono text-xs ${color[level] ?? ""}`}>
      risk {level} · {score}
    </span>
  );
}
