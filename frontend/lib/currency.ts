export const currencies = { CAD: "Canadian dollar", USD: "US dollar", GHS: "Ghanaian cedi", XOF: "West African CFA franc", XAF: "Central African CFA franc" };
export const validCurrency = (code: unknown): code is keyof typeof currencies =>
  typeof code === "string" && Object.hasOwn(currencies, code);
export const whole = (code: string) => code === "XOF" || code === "XAF";
export function money(amount: number, currency: string | null) {
  const digits = currency && whole(currency) && Number.isInteger(amount) ? 0 : 2;
  return (currency || "Unassigned") + " " + amount.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: 2 });
}
export function grouped<T extends { currency: string | null }>(rows: T[], amount: (row: T) => number) {
  const totals = new Map<string, number>();
  let missing = 0;
  for (const row of rows) {
    if (!row.currency) { missing++; continue; }
    totals.set(row.currency, (totals.get(row.currency) ?? 0) + Math.round(amount(row) * 100));
  }
  const parts = Array.from(totals, ([code, value]) => money(value / 100, code));
  if (missing) parts.push(missing + " unassigned");
  return parts.join(" · ") || "—";
}
