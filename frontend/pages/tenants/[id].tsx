import { Currency } from "@/components/Currency";
import { useState } from "react";
import Link from "next/link";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { money, date, Profile, Facts, Status } from "@/components/Records";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const id = Number(context.params?.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return { notFound: true as const };
  const row = await prisma.tenant.findUnique({
    where: { id },
    include: {
      property: { select: { id: true, name: true } },
      payments: { orderBy: { date: "desc" }, take: 5, select: { id: true, date: true, currency: true, amount: true } }
    }
  });
  if (!row) return { notFound: true as const };
  return { props: { ...row, lease_start: row.lease_start.toISOString(), lease_end: row.lease_end?.toISOString() ?? null,
    payments: row.payments.map(p => ({ ...p, date: p.date.toISOString() })) } };
}

export default function Tenant(t: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const [status, setStatus] = useState(t.status.trim().toLowerCase());
  return <Profile section="tenants" title={t.name} edit={"/tenants/" + t.id + "/edit"}
    subtitle={<><Link href={"/properties/" + t.property.id}>{t.property.name}</Link> · Unit {t.unit_number}</>}>
    <Currency entity="tenant" id={t.id} value={t.currency} />
    <Facts items={[["Monthly rent", money(t.monthly_rent, t.currency)], ["Lease start", date(t.lease_start)],
      ["Lease end", t.lease_end ? date(t.lease_end) : "No end date"],
      ["Status", <Status key={t.id} id={t.id} name={t.name} value={status} onSave={setStatus} />]]} />
    <div className="profile-grid">
      <section><h2>Recent payments</h2>
        <Link className="button-primary mb-4" href={"/payments/add?tenant=" + t.id}>Record payment</Link>
        {t.payments.map(p => <Link className="record-line" key={p.id} href={"/payments/" + p.id}>
          <span>{date(p.date)}</span><strong>{money(p.amount, p.currency)} &rarr;</strong>
        </Link>)}
        {!t.payments.length && <p>No payments recorded.</p>}
      </section>
      <section><h2>Contact</h2>
        <div className="record-line">Email {t.email ? <a href={"mailto:" + t.email}>{t.email}</a> : "unavailable"}</div>
        <div className="record-line">Phone {t.phone ? <a href={"tel:" + t.phone}>{t.phone}</a> : "unavailable"}</div>
      </section>
    </div>
  </Profile>;
}
