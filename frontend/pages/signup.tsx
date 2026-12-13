import Link from "next/link";

export default function SignupPage() {
  return <main className="auth-form-panel" style={{ minHeight: "100vh" }}><div className="auth-form"><p className="eyebrow">ACCOUNT ACCESS</p><h1>A workspace for your portfolio.</h1><p>New account registration is currently closed. If you already have an account, sign in to continue.</p><Link href="/" className="button-primary" style={{ marginTop: 24 }}>Back to sign in</Link></div></main>;
}
