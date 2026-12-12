import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/app/Card";
import { changePassword, deleteAccount, updateProfile, useAuth } from "../lib/auth";

const input = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";
const btn = "cursor-pointer rounded-md bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-50";

export default function Account() {
  const { user, load, logout } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState(user?.display_name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [cur, setCur] = useState(""); const [next, setNext] = useState(""); const [del, setDel] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); setMsg(ok); } catch (e) { setMsg(e instanceof Error ? e.message : "Something went wrong"); }
  };

  return (
    <div className="max-w-xl space-y-4">
      {msg && <p role="status" className="rounded-md border border-border bg-muted p-3 text-sm">{msg}</p>}
      <Card title="Profile">
        <label htmlFor="dn" className="text-sm text-muted-fg">Display name</label>
        <input id="dn" className={`${input} mb-2`} value={name} onChange={(e) => setName(e.target.value)} />
        <label htmlFor="em" className="text-sm text-muted-fg">Email</label>
        <input id="em" type="email" className={`${input} mb-3`} value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className={btn} onClick={() => void run(async () => { await updateProfile(name, email); await load(); }, "Profile updated")}>Save</button>
      </Card>
      <Card title="Change password">
        <input aria-label="Current password" type="password" placeholder="Current password" className={`${input} mb-2`} value={cur} onChange={(e) => setCur(e.target.value)} />
        <input aria-label="New password" type="password" placeholder="New password (10+ characters)" className={`${input} mb-3`} value={next} onChange={(e) => setNext(e.target.value)} />
        <button className={btn} disabled={next.length < 10} onClick={() => void run(() => changePassword(cur, next), "Password changed")}>Update password</button>
      </Card>
      <Card title="Delete account">
        <p className="mb-2 text-sm text-muted-fg">This permanently removes your account. Enter your password to confirm.</p>
        <input aria-label="Password to confirm deletion" type="password" className={`${input} mb-3`} value={del} onChange={(e) => setDel(e.target.value)} />
        <button className="cursor-pointer rounded-md border border-danger px-4 py-2 text-sm text-danger disabled:opacity-50" disabled={!del}
          onClick={() => void run(async () => { await deleteAccount(del); await logout(); nav("/"); }, "Account deleted")}>Delete my account</button>
      </Card>
    </div>
  );
}
