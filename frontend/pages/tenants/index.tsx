import { useState } from "react";
import Link from "next/link";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { money, date, Directory, Status } from "@/components/Records";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const tenants = await prisma.tenant.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, phone: true, unit_number: true, monthly_rent: true, status: true,
      lease_end: true, property: { select: { name: true, id: true } } }
  });
  return { props: { tenants: tenants.map(t => ({ ...t, lease_end: t.lease_end?.toISOString() ?? null })) } };
}

export default function Tenants({ tenants }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const [rows, setRows] = useState(tenants);
  return <Directory title="Tenants" rows={rows}
    action={<Link className="button-primary" href="/tenants/add">+ Add tenant</Link>}
    placeholder="Search name, phone, property or unit"
    search={t => [t.name, t.phone, t.property.name, t.unit_number].join(" ")}
    filter={["statuses", t => t.status]}
    summary={list => {
      const active = list.filter(t => t.status === "active");
      return [["Tenants", list.length], ["Active", active.length],
        ["Active monthly rent", money(active.reduce((sum, t) => sum + t.monthly_rent, 0))]];
    }}
    columns={[
      ["Tenant", t => <><Link href={"/tenants/" + t.id}>{t.name}</Link><small>{t.phone}</small></>],
      ["Property", t => <><Link href={"/properties/" + t.property.id}>{t.property.name}</Link><small>Unit {t.unit_number}</small></>],
      ["Monthly rent", t => money(t.monthly_rent)],
      ["Lease end", t => t.lease_end ? date(t.lease_end) : "No end date"],
      ["Status", t => <Status id={t.id} name={t.name} value={t.status}
        onSave={status => setRows(prev => prev.map(row => row.id === t.id ? { ...row, status } : row))} />]
    ]} />;
}
