export default function ApprovalBar({ busy, onDecide }: { busy: boolean; onDecide: (ok: boolean) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-danger p-4" role="alert">
      <p className="flex-1 text-sm">This change is high risk and waits for an administrator.</p>
      <button disabled={busy} onClick={() => onDecide(true)}
        className="cursor-pointer rounded-md bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-50">Approve</button>
      <button disabled={busy} onClick={() => onDecide(false)}
        className="cursor-pointer rounded-md border border-border px-4 py-2 text-sm disabled:opacity-50">Reject</button>
    </div>
  );
}
