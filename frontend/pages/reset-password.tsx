import Head from "next/head";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { recoveryClient } from "@/lib/recovery";

export default function ResetPassword() {
  const [stage, setStage] = useState<"checking" | "invalid" | "ready" | "done">("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const started = useRef(false);
  const client = useRef<ReturnType<typeof recoveryClient> | null>(null);

  useEffect(() => {
    // The authorization code is single-use, including under React Strict Mode.
    if (started.current) return;
    started.current = true;
    const code = new URLSearchParams(window.location.search).get("code");
    window.history.replaceState(window.history.state, "", "/reset-password");
    if (!code) { setStage("invalid"); return; }
    const recovery = recoveryClient();
    recovery.auth.exchangeCodeForSession(code).then(({ data, error }) => {
      if (error || !data.session) { setStage("invalid"); return; }
      client.current = recovery;
      setStage("ready");
    }).catch(() => setStage("invalid"));
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const recovery = client.current;
    if (!recovery || busy) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirm")) {
      setError("The passwords don’t match. Enter the same password in both boxes.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error } = await recovery.auth.updateUser({ password });
      if (error) {
        if (error.status === 401 || error.status === 403 || error.code === "session_not_found") setStage("invalid");
        else if (error.code === "same_password") setError("Choose a password different from your previous one.");
        else if (error.code === "weak_password") setError(error.message);
        else setError("We couldn’t save your password. Try again or request a new link.");
        return;
      }
      client.current = null;
      setStage("done");
      await recovery.auth.signOut({ scope: "local" }).catch(() => {});
    } catch {
      setError("Check your connection and try again.");
    } finally { setBusy(false); }
  }

  return <main className="auth-form-panel min-h-screen">
    <Head><title>Reset password | Property Manager</title></Head>
    <div className="auth-form">
      <p className="eyebrow">PROPERTY MANAGER</p>
      <h1 aria-live="polite">{{
        checking: "Checking your link...",
        invalid: "This link didn’t work",
        ready: "Choose a new password",
        done: "Password updated",
      }[stage]}</h1>
      {stage === "invalid" && <p>The link may have expired or already been used. Request another link and open it in the same browser on this device.</p>}
      {stage === "done" && <p>Sign in with your new password.</p>}
      {stage === "ready" && <form onSubmit={save} aria-busy={busy}>
        <label htmlFor="password">New password</label>
        <input type="password" id="password" name="password" autoComplete="new-password" minLength={12} required aria-describedby="hint" />
        <small id="hint">Use at least 12 characters. A few unrelated words can be easier to remember.</small>
        <label htmlFor="confirm">Enter it again</label>
        <input type="password" id="confirm" name="confirm" autoComplete="new-password" minLength={12} required />
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button-primary" disabled={busy}>{busy ? "Saving..." : "Save new password"}</button>
      </form>}
      {stage === "invalid" && <Link href="/?forgot=1" className="button-primary mt-5">Request a new link</Link>}
      <Link href="/" className={stage === "done" ? "button-primary mt-5" : "block mt-5 underline"}>Back to sign in</Link>
    </div>
  </main>;
}
