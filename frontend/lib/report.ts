import { validCurrency } from "./currency";
﻿import prisma from "./prisma";
import { balance, cents, day, inventory, shift, occupied } from "./portfolio";

export async function report(period?: string, propertyId?: number, requested?: string) {
  const today = day(new Date());
  const month = period && /^20\d\d-(0[1-9]|1[0-2])$/.test(period) ? period : today.slice(0,7);
  const months = Array.from({ length: 12 }, (_, i) => shift(month, i - 11));
  const date = { gte: new Date(months[0] + "-01"), lt: new Date(shift(month, 1) + "-01") };
  const filter = propertyId ? { property_id: propertyId } : {};
  const [options, properties, payments, expenses] = await Promise.all([
    prisma.property.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.property.findMany({
      where: { id: propertyId || undefined },
      select: { id: true, name: true, total_units: true, units: true,
        tenants: { select: { currency: true, id: true, name: true, status: true, unit_number: true,
          lease_start: true, lease_end: true, monthly_rent: true } } }
    }),
    prisma.payment.findMany({ where: { tenant: filter, OR: [{ date }, { allocation: { period: month } }] },
      select: { currency: true, tenant_id: true, date: true, amount: true, allocation: { select: { period: true } } } }),
    prisma.expense.findMany({ where: { ...filter, date }, select: { currency: true, property_id: true, date: true, amount: true, category: true } })
  ]);
  const currency = validCurrency(requested) ? requested : properties.flatMap(p => p.tenants).find(t => t.currency)?.currency
    ?? payments.find(p => p.currency)?.currency ?? expenses.find(e => e.currency)?.currency ?? "CAD";
  const missing = { tenants: properties.flatMap(p => p.tenants).filter(t => !t.currency).length,
    payments: payments.filter(p => !p.currency).length, expenses: expenses.filter(e => !e.currency).length };
  const trend = months.map(period => ({ period, income: 0, costs: 0 }));
  const current = trend[11];
  const totals = properties.map(p => {
    const units = inventory(p, today);
    return { id: p.id, name: p.name, capacity: p.total_units, occupied: units.used.length, review: units.review.length, income: 0, costs: 0 };
  });
  const byId = new Map(totals.map(p => [p.id, p]));
  const leases = properties.flatMap(p => p.tenants.map(t => ({ ...t, property: p.name, propertyId: p.id })));
  const owners = new Map(leases.map(t => [t.id, t.propertyId]));
  const paid = new Map<number, number>();
  const categories = new Map<string, number>();
  for (const p of payments) {
    if (p.currency !== currency) continue;
    const received = day(p.date).slice(0,7);
    const amount = cents(p.amount);
    const point = trend.find(m => m.period === received);
    if (point) point.income += amount;
    const property = byId.get(owners.get(p.tenant_id) ?? -1);
    if (property && received === month) property.income += amount;
    if ((p.allocation?.period ?? received) === month)
      paid.set(p.tenant_id, (paid.get(p.tenant_id) ?? 0) + amount);
  }
  for (const e of expenses) {
    if (e.currency !== currency) continue;
    const point = trend.find(m => m.period === day(e.date).slice(0,7));
    const amount = cents(e.amount);
    if (point) point.costs += amount;
    if (point === current) {
      const property = byId.get(e.property_id);
      if (property) property.costs += amount;
      categories.set(e.category, (categories.get(e.category) ?? 0) + amount);
    }
  }
  const rent = leases.filter(t => t.currency === currency).map(t => ({
    id: t.id, name: t.name, property: t.property, unit: t.unit_number,
    ...balance(t, month, today, paid.get(t.id) ?? 0)
  })).filter(t => t.expected || t.paid).sort((a,b) => b.remaining - a.remaining);
  const cutoff = day(new Date(Date.parse(today) + 60 * 86400000));
  const expiring = leases.filter(t => occupied(t, today) && t.lease_end && day(t.lease_end) <= cutoff)
    .map(t => ({ id: t.id, name: t.name, end: day(t.lease_end!) })).sort((a,b) => a.end.localeCompare(b.end));
  return { currency, missing, today, month, options, trend, current, totals, rent, expiring, categories: Array.from(categories.entries()) };
}
