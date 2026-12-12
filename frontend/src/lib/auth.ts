import { create } from "zustand";
import { j } from "./api";
import type { User } from "../types/api";

interface AuthState {
  user: User | null; ready: boolean;
  load: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}
const post = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const useAuth = create<AuthState>((set) => ({
  user: null, ready: false,
  load: async () => { try { set({ user: await j<User>("/auth/me"), ready: true }); } catch { set({ user: null, ready: true }); } },
  login: async (email, password) => { set({ user: await j<User>("/auth/login", post({ email, password })) }); },
  logout: async () => { await j("/auth/logout", { method: "POST" }).catch(() => undefined); set({ user: null }); },
}));

export const signup = (email: string, display_name: string, password: string) =>
  j<{ message: string }>("/auth/signup", post({ email, display_name, password }));
export const updateProfile = (display_name: string, email: string) =>
  j("/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ display_name, email }) });
export const changePassword = (current_password: string, new_password: string) =>
  j("/account/password", post({ current_password, new_password }));
export const deleteAccount = (password: string) =>
  j("/account", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
export const listUsers = () => j<User[]>("/admin/users");
export const patchUser = (id: number, body: { role?: string; status?: string; new_password?: string }) =>
  j(`/admin/users/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
