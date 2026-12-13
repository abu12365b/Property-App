import Link from "next/link";
import { useRouter } from "next/router";

const links = [["/signin", "Overview"], ["/properties", "Properties"], ["/tenants", "Tenants"], ["/payments", "Payments"], ["/expenses", "Expenses"], ["/financials", "Financials"]];

export default function Navbar() {
  const { pathname } = useRouter();
  return <header className="app-header"><div className="header-inner">
    <Link href="/signin" className="brand"><span className="brand-mark" aria-hidden="true">P</span>Property<span className="brand-light">Manager</span></Link>
    <nav aria-label="Main navigation" className="main-nav">{links.map(([href, label]) => {
      const active = pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={active ? "nav-link active" : "nav-link"}>{label}</Link>;
    })}</nav>
  </div></header>;
}
