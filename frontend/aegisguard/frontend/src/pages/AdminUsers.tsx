import { useEffect, useState } from "react";
import Card from "../components/app/Card";
import { listUsers, patchUser } from "../lib/auth";
import type { User } from "../types/api";

export default function AdminUsers() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => listUsers().then(setUsers).catch((e: Error) => setError(e.message));
  useEffect(() => { void load(); }, []);
  const act = (id: number, body: { role?: string; status?: string; new_password?: string }) =>
    patchUser(id, body).then(load).catch((e: Error) => setError(e.message));

  if (!users && !error) return <p className="text-muted-fg">Loading…</p>;
  return (
    <Card title="User management">
      {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
      {users && !users.length ? <p className="text-sm text-muted-fg">No users.</p> : (
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-muted-fg"><tr><th className="p-2">User</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{users?.map((u) => (
            <tr key={u.id} className="border-t border-border">
              <td className="p-2">{u.display_name}<div className="text-xs text-muted-fg">{u.email}</div></td>
              <td>{u.role}</td><td>{u.status}</td>
              <td className="space-x-2 whitespace-nowrap">
                {u.status !== "active" && <button className="cursor-pointer text-accent underline" onClick={() => void act(u.id, { status: "active" })}>Approve</button>}
                {u.status === "active" && <button className="cursor-pointer underline" onClick={() => void act(u.id, { status: "deactivated" })}>Deactivate</button>}
                <button className="cursor-pointer underline" onClick={() => void act(u.id, { role: u.role === "admin" ? "engineer" : "admin" })}>Make {u.role === "admin" ? "engineer" : "admin"}</button>
                <button className="cursor-pointer underline" onClick={() => { const p = window.prompt("New password (10+ characters)"); if (p) void act(u.id, { new_password: p }); }}>Reset password</button>
              </td>
            </tr>))}</tbody>
        </table></div>)}
    </Card>
  );
}
