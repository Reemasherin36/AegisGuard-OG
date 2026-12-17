import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import { Shield, Terminal, ScrollText, BarChart3, Info, UserCircle, Users, LogOut } from "lucide-react";
import { useAuth } from "../../lib/auth";
import ThemeToggle from "./ThemeToggle";
import AppBackdrop from "../3d/AppBackdrop";

const links = [
  { to: "/console", label: "Console", icon: Terminal },
  { to: "/audit", label: "Audit trail", icon: ScrollText },
  { to: "/evaluation", label: "Evaluation", icon: BarChart3 },
  { to: "/about", label: "About", icon: Info },
  { to: "/account", label: "Account", icon: UserCircle },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const all = user?.role === "admin" ? [...links, { to: "/admin/users", label: "Users", icon: Users }] : links;
  return (
    <div className="relative flex min-h-screen flex-col md:flex-row">
      <AppBackdrop />
      <aside className="glass relative z-10 flex items-center gap-2 border-0 border-b p-3 md:w-60 md:flex-col md:items-stretch md:border-r md:border-b-0">
        <Link to="/" className="display flex items-center gap-2 px-2 text-lg font-bold">
          <Shield size={18} className="text-accent" /> AegisGuard
        </Link>
        <nav className="flex flex-1 gap-1 overflow-x-auto md:mt-4 md:flex-col" aria-label="Main">
          {all.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                isActive ? "bg-accent text-on-accent font-medium" : "text-muted-fg hover:bg-muted hover:text-foreground"}`}>
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2 md:flex-col md:items-stretch">
          <span className="hidden truncate px-2 text-xs text-muted-fg md:block">{user?.display_name} · {user?.role}</span>
          <button onClick={() => void logout().then(() => nav("/login"))} aria-label="Sign out"
            className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-muted-fg hover:text-foreground"><LogOut size={16} /><span className="hidden md:inline">Sign out</span></button>
          <ThemeToggle />
        </div>
      </aside>
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="glass flex items-center justify-between border-0 border-b px-5 py-3">
          <span className="text-sm text-muted-fg">Verified network changes</span>
          <span className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-fg"
            title="All changes are applied to a simulated network, never to real devices.">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-accent" />Simulation environment
          </span>
        </header>
        <main className="flex-1 p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
