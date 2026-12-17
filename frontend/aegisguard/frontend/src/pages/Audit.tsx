import { useEffect, useState } from "react";
import { getAudit, tamperTest } from "../lib/api";
import type { AuditResponse, TamperResult } from "../types/api";
import Card from "../components/app/Card";

export default function Audit() {
  const [data, setData] = useState<AuditResponse | null>(null);
  const [tamper, setTamper] = useState<TamperResult | null>(null);
  const [error, setError] = useState(false);
  const load = () => getAudit().then(setData).catch(() => setError(true));
  useEffect(() => { void load(); }, []);

  if (error) return <p role="alert" className="text-danger">Could not load the audit trail. Is the backend running?</p>;
  if (!data) return <p className="text-muted-fg">Loading…</p>;
  return (
    <div className="space-y-4">
      <Card title="Hash-chained receipts">
        <p className="mb-3 text-sm">Chain status: <span className={data.chain_valid ? "text-accent" : "text-danger"}>{data.chain_valid ? "intact" : `broken at #${data.first_broken_index}`}</span></p>
        {!data.entries.length ? <p className="text-sm text-muted-fg">No receipts yet. Run a request in the console.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left font-mono text-xs">
            <thead className="text-muted-fg"><tr><th className="p-1">#</th><th>decision</th><th>reason</th><th>receipt hash</th></tr></thead>
            <tbody>{data.entries.map((e, i) => (
              <tr key={e.receipt_hash} className="border-t border-border">
                <td className="p-1">{i}</td>
                <td className={e.decision === "ALLOW" ? "text-accent" : "text-danger"}>{e.decision}</td>
                <td>{e.reason}</td><td>{e.receipt_hash.slice(0, 16)}…</td>
              </tr>))}</tbody>
          </table></div>
        )}
      </Card>
      <Card title="Tamper test">
        <button onClick={() => void tamperTest().then(setTamper)} className="cursor-pointer rounded-md border border-border px-4 py-2 text-sm">Edit one entry (on a copy)</button>
        {tamper && <p className="mt-3 text-sm">{tamper.ok
          ? `Edited entry #${tamper.tampered_index}: chain is now ${tamper.chain_valid_after_edit ? "valid" : "broken"} (first break at #${tamper.first_broken_index}).`
          : tamper.message}</p>}
      </Card>
    </div>
  );
}
