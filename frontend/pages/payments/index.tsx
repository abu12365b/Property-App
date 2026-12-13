import { grouped } from "@/lib/currency";
import Link from "next/link";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { money, date, Directory } from "@/components/Records";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const rows = await prisma.payment.findMany({
    orderBy: [{ date: "desc" }, { id: "desc" }],
    select: { currency: true, id: true, amount: true, date: true, method: true, allocation: { select: { period: true } },
      tenant: { select: { id: true, name: true } } }
  });
  return { props: { rows: rows.map(r => ({ ...r, date: r.date.toISOString() })) } };
}

export default function Payments({ rows }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <Directory title="Payments" action={<Link className="button-primary" href="/payments/add">Record payment</Link>} rows={rows}
    placeholder="Search tenant, payment or method"
    search={r => [r.currency ?? "unassigned", r.id, r.tenant.name, r.method, r.amount].join(" ")}
    filter={["methods", r => r.method || "Unspecified"]}
    summary={list => [
      ["Records", list.length],
      ["Payments received", grouped(list, r => r.amount)],
      ["Tenants", new Set(list.map(r => r.tenant.id)).size]
    ]}
    columns={[
      ["Payment", r => <Link href={"/payments/" + r.id}>{"Payment #" + r.id}</Link>],
      ["Tenant", r => <Link href={"/tenants/" + r.tenant.id}>{r.tenant.name}</Link>],
      ["Date", r => date(r.date)],
      ["Rent month", r => r.allocation?.period ?? r.date.slice(0, 7)],
      ["Method", r => r.method || "Unspecified"],
      ["Amount", r => money(r.amount, r.currency)]
    ]} />;
}
