import Link from "next/link";
import { recoveryClient } from "@/lib/recovery";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useSupabaseClient } from "@supabase/auth-helpers-react";

export default function Home() {
  const supabase = useSupabaseClient();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "request" | "sent">("login");
  useEffect(() => {
    if (router.query.forgot === "1") setMode("request");
  }, [router.query.forgot]);

  function changeMode(next: typeof mode) {
    setPassword("");
    setError(null);
    setMode(next);
  }

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const { error } = await recoveryClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + "/reset-password",
      });
      if (error && error.status === 429) {
        setError("Please wait a few minutes before requesting another link.");
      } else if (error && error.status !== 400 && error.status !== 422) {
        setError("We couldn't send the email. Please try again in a few minutes.");
      } else {
        changeMode("sent");
      }
    } catch {
      setError("We couldn't request a link. Check your connection and allow browser storage, then try again.");
    } finally { setLoading(false); }
  }

  const handleSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) setError("Sign-in failed. Check your email and password.");
      else await router.push("/signin");
    } catch {
      setError("We couldn't sign you in. Please check your connection and try again.");
    } finally { setLoading(false); }
  };

  return <main className="auth-shell">
    <section className="auth-story" aria-label="Property Manager">
      <div className="brand"><span className="brand-mark" aria-hidden="true">P</span>Property Manager</div>
      <div><h2>Good properties.<br />Great relationships.<br />All together.</h2><p>A calmer way to manage your rental portfolio, from the first lease to the everyday details.</p></div>
      <p>Your portfolio, in perspective.</p>
    </section>
    <section className="auth-form-panel"><div className="auth-form">
      {mode !== "login" ? <>
        <h1 aria-live="polite">{mode === "sent" ? "Check your email" : "Forgot your password?"}</h1>
        {mode === "sent" ? <>
          <p>If <strong>{email.trim()}</strong> is registered, you’ll receive a reset link. Open the newest link in this browser on this device.</p>
          <p className="mt-4">No email yet? Check your spam folder or check the address you entered.</p>
          <button className="button-secondary" onClick={() => changeMode("request")}>Check email or request another link</button>
        </> : <>
          <p>Enter your sign-in email. We’ll send a link to choose a new password.</p>
          <form onSubmit={sendLink} aria-busy={loading}>
            <label htmlFor="reset-email">Email address</label>
            <input id="reset-email" type="email" autoComplete="email" required readOnly={loading}
              value={email} onChange={e => setEmail(e.target.value)} />
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button-primary" disabled={loading}>{loading ? "Sending..." : "Send reset link"}</button>
          </form>
        </>}
        <button className="block underline text-sm py-2" disabled={loading} onClick={() => changeMode("login")}>Back to sign in</button>
      </> : <>
      <p className="eyebrow">WELCOME BACK</p><h1>Make yourself at home.</h1><p>Sign in to your property management workspace.</p>
      <form onSubmit={handleSignIn} aria-busy={loading}>
        {router.query.access === "denied" && <div className="form-error" role="alert">Portfolio access unavailable. Contact your administrator or use another account.</div>}
        {error && <div className="form-error" role="alert" id="signin-error">{error}</div>}
        <label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} aria-describedby={error ? "signin-error" : undefined} required />
        <label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} required />
        <button type="button" className="justify-self-end text-sm underline text-[#245e51]" disabled={loading} onClick={() => changeMode("request")}>Forgot password?</button>
        <button type="submit" className="button-primary" disabled={loading}>{loading ? "Signing in..." : "Sign in to your workspace"}</button>
      </form>
      <p style={{ marginTop: 24 }}>Need access? <Link href="/signup" style={{ color: "#245e51", textDecoration: "underline" }}>Account information</Link></p>
      </>}
    </div></section>
  </main>;
}
