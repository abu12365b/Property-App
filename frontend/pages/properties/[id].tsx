import { Currency } from "@/components/Currency";
import Entry from "@/components/Entry";
import { day, inventory } from "@/lib/portfolio";
import Link from "next/link";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { money, date, Profile, Facts, label } from "@/components/Records";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const id = Number(context.params?.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return { notFound: true as const };
  const row = await prisma.property.findUnique({
    where: { id },
    include: { units: true, tenants: {
      select: { id: true, name: true, unit_number: true, lease_start: true, lease_end: true, status: true },
      orderBy: { unit_number: "asc" }
    } }
  });
  if (!row) return { notFound: true as const };
  return { props: { ...row, inventory: inventory(row, day(new Date())),
    tenants: row.tenants.map(({ id, name, unit_number, status }) => ({ id, name, unit_number, status })),
    created_at: row.created_at.toISOString(), updated_at: row.updated_at.toISOString() } };
}

export default function Property(p: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <Profile section="properties" title={p.name} edit={"/properties/" + p.id + "/edit"}
    subtitle={[p.address, p.city, p.postal_code, p.country].filter(Boolean).join(", ")}>
    <Currency entity="property" id={p.id} value={p.currency} />
    <Facts items={[["Monthly rent", money(p.monthly_rent, p.currency)], ["Units", p.total_units],
      ["Property type", label(p.type)], ["Status", label(p.status)]]} />
    <section className="table-panel unit-list">
      <h2>Units &middot; {p.inventory.used.length} occupied of {p.total_units}</h2>
      {p.inventory.numbers.map(number => <div className="record-line" key={number}>
        <strong>Unit {number}</strong>
        {p.inventory.used.includes(number) ? "Occupied" : p.inventory.review.includes(number) ? "Review lease or status" :
          <Link href={{ pathname: "/tenants/add", query: { property: p.id, unit: number } }}>Vacant ? Assign tenant &rarr;</Link>}
      </div>)}
      {p.total_units > p.inventory.numbers.length && <>
        <p>{p.total_units - p.inventory.numbers.length} unnamed vacant units</p>
        <Entry kind="unit" id={p.id} />
      </>}
      {p.inventory.numbers.length > p.total_units && <p role="alert">Check unit labels and property capacity.</p>}
      <Link href={"/signin?property=" + p.id + "#rent"}>View rent and cash flow &rarr;</Link>{" "}
      <Link className="button-secondary" href={"/expenses/add?property=" + p.id}>+ Record expense</Link>
    </section>
    <div className="profile-grid">
      <section><h2>Tenants</h2>
        {p.tenants.map(t => <Link className="record-line" key={t.id} href={"/tenants/" + t.id}>
          <strong>{t.name}</strong><span>Unit {t.unit_number} · {label(t.status.trim().toLowerCase())} &rarr;</span>
        </Link>)}
        {!p.tenants.length && <p>No tenants assigned.</p>}
        <Link className="button-secondary mt-5" href={"/tenants/add?property=" + p.id}>+ Add tenant</Link>
      </section>
      <section><h2>Property notes</h2><p className="whitespace-pre-wrap">{p.notes || "No notes yet."}</p>
        <p className="mt-6">Added {date(p.created_at)}<br />Updated {date(p.updated_at)}</p>
      </section>
    </div>
  </Profile>;
}
