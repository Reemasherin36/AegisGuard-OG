import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { motion, useAnimationControls } from "motion/react";
import AuthLayout from "../components/auth/AuthLayout";
import Field from "../components/auth/Field";
import { signup } from "../lib/auth";

export default function Signup() {
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const shake = useAnimationControls();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { setDone((await signup(f.email, f.name, f.password)).message); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not sign up"); void shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } }); }
    finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Request access">
      {done ? <p role="status" className="text-sm">{done}</p> : (
        <motion.form animate={shake} onSubmit={(e) => void submit(e)} noValidate>
          <Field id="name" label="Display name" autoComplete="name" value={f.name} onChange={set("name")} required />
          <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} onChange={set("email")} required />
          <Field id="password" label="Password (10+ characters)" type="password" autoComplete="new-password" value={f.password} onChange={set("password")} required minLength={10} />
          {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
          <button disabled={busy || f.password.length < 10 || !f.email || !f.name} className="w-full cursor-pointer rounded-md bg-accent py-2 font-semibold text-on-accent disabled:opacity-60">
            {busy ? "Creating…" : "Create account"}
          </button>
        </motion.form>)}
      <p className="mt-4 text-center text-sm text-muted-fg">Already approved? <Link to="/login" className="text-accent underline">Sign in</Link></p>
    </AuthLayout>
  );
}
