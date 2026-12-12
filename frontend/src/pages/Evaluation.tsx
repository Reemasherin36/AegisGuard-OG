import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getEval } from "../lib/api";
import type { EvalResponse } from "../types/api";
import Card from "../components/app/Card";

export default function Evaluation() {
  const [data, setData] = useState<EvalResponse | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { getEval().then(setData).catch(() => setError(true)); }, []);

  if (error) return <p role="alert" className="text-danger">Could not load results. Is the backend running?</p>;
  if (!data) return <p className="text-muted-fg">Loading…</p>;
  if (!data.results) return <p className="text-muted-fg">Awaiting evaluation. Run <code>python -m backend.eval.run_ablation</code>.</p>;
  const rows = Object.entries(data.results.settings).map(([name, m]) => ({ name, ...m }));
  return (
    <div className="space-y-4">
      <Card title="Ablation">
        <p className="mb-3 text-xs text-muted-fg">{data.results.note} {data.results.repeats} repeats per scenario.</p>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-muted-fg"><tr><th className="p-2">Setting</th><th>Unsafe blocked %</th><th>Semantic errors caught %</th><th>False-block %</th><th>Repair success %</th><th>p95 ms</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.name} className="border-t border-border font-mono">
              <td className="p-2">{r.name}</td><td>{r.unsafe_actions_blocked_pct}</td><td>{r.semantic_errors_caught_pct}</td>
              <td>{r.false_block_rate_pct}</td><td>{r.repair_success_pct}</td><td>{r.p95_latency_ms}</td>
            </tr>))}</tbody>
        </table></div>
      </Card>
      <Card title="Unsafe blocked vs false blocks">
        <div className="h-64" role="img" aria-label="Bar chart comparing unsafe actions blocked and false-block rate per setting">
          <ResponsiveContainer><BarChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" stroke="var(--muted-fg)" /><YAxis stroke="var(--muted-fg)" domain={[0, 100]} />
            <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)" }} /><Legend />
            <Bar dataKey="unsafe_actions_blocked_pct" name="Unsafe blocked %" fill="var(--accent)" />
            <Bar dataKey="false_block_rate_pct" name="False-block %" fill="var(--danger)" />
          </BarChart></ResponsiveContainer>
        </div>
      </Card>
      <Card title="Intent classifier">
        {!data.classifier ? <p className="text-sm text-muted-fg">Awaiting evaluation.</p> : (
          <div className="space-y-2 text-sm">
            <p>Accuracy on {data.classifier.n_test} held-out requests: <span className="font-mono">{data.classifier.accuracy}</span></p>
            <table className="font-mono text-xs"><thead><tr><th className="p-1 text-left text-muted-fg">true \ predicted</th>{data.classifier.labels.map((l) => <th key={l} className="p-1">{l}</th>)}</tr></thead>
              <tbody>{data.classifier.confusion_matrix.map((r, i) => (<tr key={i}><td className="p-1 text-muted-fg">{data.classifier?.labels[i]}</td>{r.map((v, j) => <td key={j} className={`p-1 text-center ${i === j ? "text-accent" : ""}`}>{v}</td>)}</tr>))}</tbody></table>
            <p className="text-xs text-muted-fg">{data.classifier.note}</p>
          </div>)}
      </Card>
      <Card title="Risk scorer (ROC-AUC, GroupKFold)">
        {!data.risk ? <p className="text-sm text-muted-fg">Awaiting evaluation.</p> : (
          <div className="space-y-2 text-sm">
            {Object.entries(data.risk.roc_auc).map(([k, v]) => <p key={k}><span className="font-mono">{k}</span>: {v}</p>)}
            <p className="text-xs text-muted-fg">{data.risk.n_rows} rows from {data.risk.n_source_configs} real configs. {data.risk.note}</p>
          </div>)}
      </Card>
    </div>
  );
}
