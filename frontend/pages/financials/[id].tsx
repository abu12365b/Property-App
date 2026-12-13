import { Currency } from "@/components/Currency";
import Link from "next/link";
import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import { pageGuard } from "@/lib/access";
import prisma from "@/lib/prisma";
import { money, Profile, Facts } from "@/components/Records";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const id = Number(context.params?.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return { notFound: true as const };
  const row = await prisma.financial.findUnique({
    where: { id }, include: { property: { select: { id: true, name: true } } }
  });
  if (!row) return { notFound: true as const };
  return { props: row };
}

export default function RecordDetails(r: InferGetServerSidePropsType<typeof getServerSideProps>) {
  return <Profile section="financials" title={r.category} subtitle={"Financials / Record #" + r.id}>
    <Currency entity="financial" id={r.id} value={r.currency} />
    <Facts items={[
      ["Property", <Link key="related" href={"/properties/" + r.property.id}>{r.property.name}</Link>],

      ["Frequency", r.recurring ? "Recurring" : "One-time"],
      ["Amount", money(r.amount, r.currency)]
    ]} />

  </Profile>;
}
