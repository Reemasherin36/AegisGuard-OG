import { create } from "zustand";

type Theme = "dark" | "light";
const read = (): Theme => (localStorage.getItem("ag-theme") === "light" ? "light" : "dark");

export const useTheme = create<{ theme: Theme; toggle: () => void }>((set, get) => ({
  theme: read(),
  toggle: () => {
    const next: Theme = get().theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("ag-theme", next);
    set({ theme: next });
  },
}));
