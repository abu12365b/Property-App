import { protectedPage } from "@/lib/access";
export const getServerSideProps = protectedPage;
import Link from "next/link";

const sections = [
  { href: "/properties", label: "Properties", description: "A clear view of every address in your portfolio.", action: "View properties" },
  { href: "/tenants", label: "Tenants", description: "Keep people, contact details, and lease statuses organized.", action: "Manage tenants" },
  { href: "/payments", label: "Payments", description: "Follow rent payments and stay on top of your records.", action: "View payments" },
  { href: "/expenses", label: "Expenses", description: "Keep property costs together and easy to find.", action: "Review expenses" },
  { href: "/financials", label: "Financials", description: "Bring your financial records into focus.", action: "Explore financials" },
];

export default function Dashboard() {
  return <main className="dashboard">
    <section className="page-heading"><div><p className="eyebrow">YOUR WORKSPACE</p><h1>A little clarity.<br />A better managed portfolio.</h1><p className="page-description">Everything you need to look after your properties, all in one place.</p></div><Link href="/properties/add" className="button-primary">+ Add a property</Link></section>
    <section className="overview-banner" aria-label="Getting started"><div><span className="eyebrow">BUILT AROUND YOUR DAY</span><h2>Less admin. More peace of mind.</h2><p>Start with your properties, connect your tenants, and keep your records together.</p></div><Link href="/tenants/add" className="button-secondary">Add a tenant <span aria-hidden="true">&nearr;</span></Link></section>
    <div className="section-heading"><h2>Manage your portfolio</h2><span>One workspace. Every detail.</span></div>
    <section className="workspace-grid" aria-label="Portfolio tools">{sections.map((section, index) => <Link key={section.href} href={section.href} className="workspace-card"><span className="card-number">0{index + 1}<span aria-hidden="true">&nearr;</span></span><h2>{section.label}</h2><p>{section.description}</p><span className="card-action">{section.action} <span aria-hidden="true">&rarr;</span></span></Link>)}</section>
  </main>;
}
