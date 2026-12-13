import { Currency } from "@/components/Currency";
import Link from "next/link";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { money, date, Profile, Facts } from "@/components/Records";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const id = Number(context.params?.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return { notFound: true as const };
  const row = await prisma.expense.findUnique({
    where: { id }, include: { property: { select: { id: true, name: true } } }
  });
  if (!row) return { notFound: true as const };
  return { props: { ...row, date: row.date.toISOString() } };
}

export default function RecordDetails(r: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <Profile section="expenses" title={r.description} subtitle={"Expenses / Record #" + r.id}>
    <Currency entity="expense" id={r.id} value={r.currency} />
    <Facts items={[
      ["Property", <Link key="related" href={"/properties/" + r.property.id}>{r.property.name}</Link>],
      ["Date", date(r.date)],
      ["Category", r.category],
      ["Frequency", r.recurring ? "Recurring" : "One-time"],
      ["Amount", money(r.amount, r.currency)]
    ]} />
    <section className="table-panel p-6"><h2>Notes</h2><p className="whitespace-pre-wrap">{r.notes || "No notes recorded."}</p></section>
  </Profile>;
}
