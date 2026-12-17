import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import ThemeToggle from "../app/ThemeToggle";

const links = [["#how", "How it works"], ["#layers", "Architecture"], ["#results", "Results"], ["#about", "About"]];

export default function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 px-4 pt-4">
      <nav className="glass mx-auto flex max-w-6xl items-center justify-between rounded-full px-5 py-2.5" aria-label="Primary">
        <a href="#top" className="display flex items-center gap-2 text-lg font-bold"><Shield size={18} className="text-accent" />AegisGuard</a>
        <ul className="hidden gap-7 text-sm text-muted-fg md:flex">
          {links.map(([h, l]) => <li key={h}><a href={h} className="transition-colors hover:text-foreground">{l}</a></li>)}
        </ul>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/login" className="rounded-full border border-border px-4 py-1.5 text-sm hover:bg-muted">Sign in</Link>
          <Link to="/signup" className="hidden rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-on-accent sm:block">Request access</Link>
        </div>
      </nav>
    </header>
  );
}
