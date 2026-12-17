import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../lib/auth";

export function RequireAuth() {
  const { user, ready, load } = useAuth();
  useEffect(() => { if (!ready) void load(); }, [ready, load]);
  if (!ready) return <p className="p-6 text-muted-fg">Loading…</p>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export function RequireAdmin() {
  const user = useAuth((s) => s.user);
  return user?.role === "admin" ? <Outlet /> : <Navigate to="/console" replace />;
}
