import { grouped } from "@/lib/currency";
import Link from "next/link";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { money, date, Directory } from "@/components/Records";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const rows = await prisma.expense.findMany({
    orderBy: [{ date: "desc" }, { id: "desc" }],
    select: { currency: true, id: true, amount: true, date: true, description: true, category: true, recurring: true,
      property: { select: { id: true, name: true } } }
  });
  return { props: { rows: rows.map(r => ({ ...r, date: r.date.toISOString() })) } };
}

export default function Expenses({ rows }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <Directory title="Expenses" action={<Link className="button-primary" href="/expenses/add">+ Record expense</Link>} rows={rows}
    placeholder="Search property, category or record"
    search={r => [r.currency ?? "unassigned", r.id, r.property.name, r.category, r.description, r.amount].join(" ")}
    filter={["frequencies", r => r.recurring ? "Recurring" : "One-time"]}
    summary={list => [
      ["Records", list.length],
      ["Recorded expenses", grouped(list, r => r.amount)],
      ["Recurring entries", list.filter(r => r.recurring).length]
    ]}
    columns={[
      ["Expense", r => <Link href={"/expenses/" + r.id}>{r.description}</Link>],
      ["Property", r => <Link href={"/properties/" + r.property.id}>{r.property.name}</Link>],
      ["Date", r => date(r.date)],
      ["Category", r => r.category],
      ["Frequency", r => r.recurring ? "Recurring" : "One-time"],
      ["Amount", r => money(r.amount, r.currency)]
    ]} />;
}
