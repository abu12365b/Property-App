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
  const row = await prisma.payment.findUnique({
    where: { id }, include: { allocation: { select: { period: true } }, tenant: { select: { id: true, name: true } } }
  });
  if (!row) return { notFound: true as const };
  return { props: { ...row, date: row.date.toISOString() } };
}

export default function RecordDetails(r: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <Profile section="payments" title={"Payment #" + r.id} subtitle={"Payments / Record #" + r.id}>
    <Currency entity="payment" id={r.id} value={r.currency} />
    <Facts items={[
      ["Tenant", <Link key="related" href={"/tenants/" + r.tenant.id}>{r.tenant.name}</Link>],
      ["Date", date(r.date)],
      ["Rent month", r.allocation?.period ?? r.date.slice(0, 7)],
      ["Method", r.method || "Unspecified"],
      ["Amount", money(r.amount, r.currency)]
    ]} />

  </Profile>;
}
