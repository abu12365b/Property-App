import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { day } from "@/lib/portfolio";
import { whole } from "@/lib/currency";
import { Codes } from "@/components/Currency";

export async function getServerSideProps(ctx: GetServerSidePropsContext) {
  const denied = await pageGuard(ctx);
  if (denied) return denied;
  const properties = await prisma.property.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return { props: { properties, today: day(new Date()) } };
}

export default function AddExpense({ properties, today }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const router = useRouter();
  const [currency, setCurrency] = useState("");
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  return <main className="records task-page">
    <Link href="/expenses" className="back">&larr; Expenses</Link>
    <header className="page-heading"><h1>Record expense</h1></header>
    {!properties.length ? <Link href="/properties/add">Add a property to record your first expense &rarr;</Link> : <form className="table-panel expense-form" onSubmit={async e => {
      e.preventDefault();
      if (busy) return;
      const data = Object.fromEntries(new FormData(e.currentTarget));
      const requestId = token || crypto.randomUUID();
      setToken(requestId);
      setBusy(true);
      setError("");
      try {
        const res = await fetch("/api/portfolio", { method: "POST",
          headers: { "Content-Type": "application/json", "X-Portfolio-Request": "1" },
          body: JSON.stringify({ ...data, kind: "expense", requestId, id: Number(data.id), recurring: !!data.recurring }) });
        const result = await res.json();
        if (!res.ok) { setError(result.error); return; }
        await router.replace("/expenses/" + result.id + "?saved=1");
      } catch { setError("Could not confirm the save. Check expenses before trying again."); }
      finally { setBusy(false); }
    }}>
      <label>Property<select name="id" defaultValue={String(router.query.property || "")} required>
        <option value="">Choose property</option>
        {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select></label>
      <label>Category<select name="category">{["Repairs","Maintenance","Utilities","Insurance","Taxes","Cleaning","Management","Other"].map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Description<input name="description" required maxLength={250} placeholder="Replaced kitchen faucet" /></label>
      <label>Date paid<input type="date" name="date" required max={today} defaultValue={today} /></label>
      <label>Currency<select name="currency" value={currency} onChange={e => setCurrency(e.target.value)} required><option value="">Choose currency</option><Codes /></select></label>
      <label>Amount<input name="amount" type="number" required min={whole(currency) ? 1 : 0.01} step={whole(currency) ? 1 : 0.01} /></label>
      <label>Notes (optional)<textarea name="notes" maxLength={2000} /></label>
      <label><input name="recurring" type="checkbox" /> This cost repeats. Only this payment will be saved.</label>
      {error && <p role="alert">{error}</p>}
      <button className="button-primary" disabled={busy}>{busy ? "Saving..." : "Save expense"}</button>
    </form>}
  </main>;
}
