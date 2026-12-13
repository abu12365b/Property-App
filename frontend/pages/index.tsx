import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/router";
import { useSupabaseClient } from "@supabase/auth-helpers-react";

export default function Home() {
  const supabase = useSupabaseClient();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      <p className="eyebrow">WELCOME BACK</p><h1>Make yourself at home.</h1><p>Sign in to your property management workspace.</p>
      <form onSubmit={handleSignIn} aria-busy={loading}>
        {router.query.access === "denied" && <div className="form-error" role="alert">Portfolio access unavailable. Contact your administrator or use another account.</div>}
        {error && <div className="form-error" role="alert" id="signin-error">{error}</div>}
        <label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} aria-describedby={error ? "signin-error" : undefined} required />
        <label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} required />
        <button type="submit" className="button-primary" disabled={loading}>{loading ? "Signing in..." : "Sign in to your workspace"}</button>
      </form>
      <p style={{ marginTop: 24 }}>Need access? <Link href="/signup" style={{ color: "#245e51", textDecoration: "underline" }}>Account information</Link></p>
    </div></section>
  </main>;
}
