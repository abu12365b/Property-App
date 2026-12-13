import { useSupabaseClient } from "@supabase/auth-helpers-react";
import Link from "next/link";
import { useRouter } from "next/router";

const links = [["/signin", "Overview"], ["/properties", "Properties"], ["/tenants", "Tenants"], ["/payments", "Payments"], ["/expenses", "Expenses"], ["/financials", "Financials"]];

export default function Navbar() {
  const client = useSupabaseClient();
  const { pathname } = useRouter();
  return <header className="app-header"><div className="header-inner">
    <Link href="/signin" className="brand"><span className="brand-mark" aria-hidden="true">P</span>Property<span className="brand-light">Manager</span></Link>
    <nav aria-label="Main navigation" className="main-nav">{links.map(([href, label]) => {
      const active = pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={active ? "nav-link active" : "nav-link"}>{label}</Link>;
    })}<button className="nav-link whitespace-nowrap" onClick={async () => {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) window.alert("Sign out failed. Please try again.");
      else window.location.replace("/");
    }}>Sign out</button></nav>
  </div></header>;
}
