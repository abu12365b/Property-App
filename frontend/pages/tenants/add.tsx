import { useState } from "react";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { useRouter } from "next/router";
import Link from "next/link";
import { Codes } from "@/components/Currency";
import { statuses, label } from "@/components/Records";
import { whole } from "@/lib/currency";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";

export async function getServerSideProps(ctx: GetServerSidePropsContext) {
  const denied = await pageGuard(ctx);
  if (denied) return denied;
  const properties = await prisma.property.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return { props: { properties } };
}

export default function AddTenant({ properties }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const router = useRouter();
  const [currency, setCurrency] = useState("");
  const [start, setStart] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [property, setProperty] = useState(String(router.query.property || ""));
  const [unit, setUnit] = useState(String(router.query.unit || ""));
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/tenants", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Portfolio-Request": "1" },
        body: JSON.stringify({ ...data, property_id: Number(property), monthly_rent: Number(data.monthly_rent) })
      });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Check the tenant details and try again."); return; }
      await router.replace("/tenants/" + result.id + "?saved=1");
    } catch { setError("We could not confirm the save. Check the tenant list before trying again."); }
    finally { setBusy(false); }
  }
  return <main className="records task-page">
    <Link href="/tenants" className="back">&larr; Tenants</Link>
    <header className="page-heading"><h1>Add a tenant</h1></header>
    {!properties.length ? <Link href="/properties/add">Add a property before adding a tenant &rarr;</Link> :
    <form className="task-panel" onSubmit={save}>
      <fieldset><legend>Tenant details</legend>
        <label>Full name<input name="name" autoComplete="name" required pattern=".*\S.*" /></label>
        <label>Phone (optional)<input name="phone" type="tel" /></label>
        <label>Email (optional)<input name="email" type="email" /></label>
      </fieldset>
      <fieldset><legend>Where do they live?</legend>
        <label>Property<select value={property} required onChange={e => { setProperty(e.target.value); setUnit(""); }}>
          <option value="">Choose a property</option>
          {properties.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}
        </select></label>
        <label>Unit number<input name="unit_number" maxLength={64} required value={unit} onChange={e => setUnit(e.target.value)} /></label>
        <label>Tenant status<select name="status" required defaultValue="">
          <option value="">Choose a status</option>
          {statuses.map(s => <option value={s} key={s}>{label(s)}</option>)}
        </select></label>
      </fieldset>
      <fieldset><legend>Rent and lease</legend>
        <label>Currency<select name="currency" required value={currency} onChange={e => setCurrency(e.target.value)}>
          <option value="">Choose a currency</option><Codes />
        </select></label>
        <label>Monthly rent {currency}<input type="number" name="monthly_rent" required min="0" step={whole(currency) ? 1 : 0.01} /></label>
        <label>Lease starts<input type="date" required name="lease_start" value={start} onChange={e => setStart(e.target.value)} /></label>
        <label>Lease ends (optional)<input type="date" min={start} name="lease_end" /></label>
      </fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="task-actions"><button className="button-primary" disabled={busy}>{busy ? "Saving..." : "Save tenant"}</button>
        <Link href="/tenants" className="button-secondary">Cancel</Link></div>
    </form>}
  </main>;
}
