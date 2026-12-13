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
    include: { tenants: {
      select: { id: true, name: true, unit_number: true, status: true },
      orderBy: { unit_number: "asc" }
    } }
  });
  if (!row) return { notFound: true as const };
  return { props: { ...row, created_at: row.created_at.toISOString(), updated_at: row.updated_at.toISOString() } };
}

export default function Property(p: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <Profile section="properties" title={p.name} edit={"/properties/" + p.id + "/edit"}
    subtitle={[p.address, p.city, p.postal_code, p.country].filter(Boolean).join(", ")}>
    <Facts items={[["Monthly rent", money(p.monthly_rent)], ["Units", p.total_units],
      ["Property type", label(p.type)], ["Status", label(p.status)]]} />
    <div className="profile-grid">
      <section><h2>Tenants</h2>
        {p.tenants.map(t => <Link className="record-line" key={t.id} href={"/tenants/" + t.id}>
          <strong>{t.name}</strong><span>Unit {t.unit_number} · {label(t.status)} &rarr;</span>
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
