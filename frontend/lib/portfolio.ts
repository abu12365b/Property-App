export const day = (d: Date) => d.toISOString().slice(0, 10);
export const cents = (amount: number) => Math.round(amount * 100);
export const unitKey = (number: string) => number.trim().toUpperCase();

export function shift(month: string, offset: number) {
  const d = new Date(month + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + offset);
  return day(d).slice(0, 7);
}

type Lease = { status: string; lease_start: Date; lease_end: Date | null; unit_number: string };
export function occupied(t: Lease, today: string) {
  return t.status === "active" && day(t.lease_start) <= today && (!t.lease_end || day(t.lease_end) >= today);
}

export function inventory(property: { units: { number: string }[]; tenants: Lease[] }, today: string) {
  const numbers = new Set(property.units.map(u => unitKey(u.number)));
  const used = new Set<string>();
  for (const t of property.tenants) {
    const number = unitKey(t.unit_number);
    if (number && occupied(t, today)) used.add(number);
  }
  return { numbers: Array.from(new Set([...used, ...numbers])).sort((a,b) => a.localeCompare(b, "en", { numeric: true })),
    used: Array.from(used) };
}

export function balance(t: Lease & { monthly_rent: number }, month: string, today: string, paid: number) {
  const start = day(t.lease_start);
  const end = t.lease_end && day(t.lease_end);
  const due = start > month + "-01" ? start : month + "-01";
  const overlaps = start.slice(0,7) <= month && (!end || end >= due);
  const eligible = overlaps && (t.status === "active" || (!!end && ["moved_out","evicted"].includes(t.status)));
  const expected = eligible ? cents(t.monthly_rent) : 0;
  const remaining = Math.max(0, expected - paid);
  const status = paid > expected ? "Excess" : !remaining ? "Paid" :
    paid > 0 ? "Partial" : due < today ? "Overdue" : due === today ? "Due today" : "Upcoming";
  return { expected, remaining, paid, due, status, late: remaining > 0 && due < today };
}
