import { grouped } from "@/lib/currency";
import Link from "next/link";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { money, Directory } from "@/components/Records";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const rows = await prisma.financial.findMany({
    orderBy: { category: "asc" },
    select: { currency: true, id: true, amount: true, category: true, recurring: true,
      property: { select: { id: true, name: true } } }
  });
  return { props: { rows } };
}

export default function Financials({ rows }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <Directory title="Financials" action={<Link className="button-primary" href="/signin#analytics">View cash flow</Link>} rows={rows}
    placeholder="Search property, category or record"
    search={r => [r.currency, r.id, r.property.name, r.category, r.amount].join(" ")}
    filter={["frequencies", r => r.recurring ? "Recurring" : "One-time"]}
    summary={list => [
      ["Records", list.length],
      ["Sum of listed amounts", grouped(list, r => r.amount)],
      ["Recurring entries", list.filter(r => r.recurring).length]
    ]}
    columns={[
      ["Category", r => <Link href={"/financials/" + r.id}>{r.category}</Link>],
      ["Property", r => <Link href={"/properties/" + r.property.id}>{r.property.name}</Link>],

      ["Frequency", r => r.recurring ? "Recurring" : "One-time"],
      ["Amount", r => money(r.amount, r.currency)]
    ]} />;
}
