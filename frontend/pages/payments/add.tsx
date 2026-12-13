import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { useState } from "react";
import Link from "next/link";
import Select from "react-select";
import { Currency } from "@/components/Currency";
import Entry from "@/components/Entry";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { day } from "@/lib/portfolio";
import { money } from "@/lib/currency";

export async function getServerSideProps(ctx: GetServerSidePropsContext) {
  const denied = await pageGuard(ctx);
  if (denied) return denied;
  const tenants = await prisma.tenant.findMany({
    select: { id: true, name: true, currency: true, monthly_rent: true, unit_number: true,
      property: { select: { name: true } } }, orderBy: { name: "asc" }
  });
  const today = day(new Date());
  const month = String(ctx.query.month);
  return { props: { tenants, today, initial: Number(ctx.query.tenant) || 0,
    period: /^20\d\d-(0[1-9]|1[0-2])$/.test(month) ? month : today.slice(0,7) } };
}

export default function Payment({ tenants, initial, today, period }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const [id, setId] = useState(initial);
  const tenant = tenants.find(t => t.id === id);
  const options = tenants.map(t => ({ value: t.id, label: t.name + " · " + t.property.name + " · Unit " + t.unit_number }));
  return <main className="records task-page">
    <Link className="back" href="/payments">&larr; Payments</Link>
    <header className="page-heading"><h1>Record a rent payment</h1></header>
    <section className="task-panel">
      {!tenants.length ? <Link href="/tenants/add">Add your first tenant to record a payment &rarr;</Link> : <>
        <label htmlFor="payer">Who paid?</label>
        <Select inputId="payer" instanceId="payer" options={options} value={options.find(o => o.value === id) ?? null}
          placeholder="Search by tenant, property or unit" onChange={option => setId(option?.value ?? 0)} />
      </>}
      {tenant && (tenant.currency ? <>
        <p className="task-hint">Monthly rent is {money(tenant.monthly_rent, tenant.currency)}. Enter the amount you received, even if it was only part of the rent.</p>
        <Entry key={tenant.id} kind="payment" id={tenant.id} currency={tenant.currency} today={today} period={period} />
      </> : <div className="task-hint">
        <p>Choose the currency for this tenant’s rent to continue. This also saves it on their profile.</p>
        <Currency key={tenant.id} entity="tenant" id={tenant.id} value={null} />
      </div>)}
    </section>
  </main>;
}
