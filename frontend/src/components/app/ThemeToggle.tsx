import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../lib/theme";

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      className="cursor-pointer rounded-md border border-border p-2 text-muted-fg transition-colors hover:text-foreground">
      {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
