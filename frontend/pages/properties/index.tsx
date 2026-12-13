import { money } from "@/lib/currency";
import { pageGuard } from "@/lib/access";
import Link from "next/link";
import { useState } from "react";
import prisma from "../../lib/prisma";

interface Property { currency: string | null; id: number; name: string; city: string; monthly_rent: number; }

export default function PropertiesPage({ properties }: { properties: Property[] }) {
  const [query, setQuery] = useState("");
  const visible = properties.filter(property => `${property.name} ${property.city}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <main>
    <section className="page-heading"><div><p className="eyebrow">YOUR PORTFOLIO</p><h1>Properties</h1><p className="page-description">{properties.length} {properties.length === 1 ? "property" : "properties"}. Every address, in one place.</p></div><Link href="/properties/add" className="button-primary">+ Add a property</Link></section>
    <section className="table-panel" aria-label="Property directory">
      <div className="table-toolbar"><label htmlFor="property-search" className="sr-only">Search properties by name or city</label><input id="property-search" type="search" className="search-input" placeholder="Search by property name or city..." value={query} onChange={event => setQuery(event.target.value)} /></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th scope="col">Property</th><th scope="col">City</th><th scope="col">Monthly rent</th></tr></thead><tbody>{visible.map(property => <tr key={property.id}><td><Link href={`/properties/${property.id}`}>{property.name}</Link></td><td>{property.city}</td><td>{money(property.monthly_rent, property.currency)}</td></tr>)}</tbody></table></div>
      {visible.length === 0 && <div className="empty-state"><h2>{query ? "No matching properties" : "Your portfolio starts here"}</h2><p>{query ? "Try a different property name or city." : "Add your first property to start organizing your portfolio."}</p>{!query && <Link href="/properties/add" className="button-primary" style={{ marginTop: 20 }}>Add a property</Link>}</div>}
      <p className="table-toolbar" aria-live="polite" style={{ fontSize: 12, color: "#74847a" }}>Showing {visible.length} of {properties.length} properties</p>
    </section>
  </main>;
}

export async function getServerSideProps(context: import("next").GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const properties = await prisma.property.findMany({ select: { id: true, name: true, city: true, currency: true, monthly_rent: true }, orderBy: { name: "asc" } });
  return { props: { properties } };
}
