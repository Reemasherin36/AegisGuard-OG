import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useAnimationControls } from "motion/react";
import AuthLayout from "../components/auth/AuthLayout";
import Field from "../components/auth/Field";
import { useAuth } from "../lib/auth";

export default function Login() {
  const nav = useNavigate();
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pushIn, setPushIn] = useState(false);
  const shake = useAnimationControls();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await login(email, password);
      setPushIn(true);                       // camera push-in + fade, then enter the console
      setTimeout(() => nav("/console"), 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
      void shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Sign in" pushIn={pushIn}>
      <motion.form animate={shake} onSubmit={(e) => void submit(e)} noValidate>
        <Field id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Field id="password" label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
        <button disabled={busy || !email || !password} className="w-full cursor-pointer rounded-md bg-accent py-2 font-semibold text-on-accent disabled:opacity-60">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </motion.form>
      <p className="mt-4 text-center text-sm text-muted-fg">No account? <Link to="/signup" className="text-accent underline">Request access</Link></p>
    </AuthLayout>
  );
}
