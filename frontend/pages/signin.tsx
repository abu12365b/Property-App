import type { GetServerSidePropsContext, InferGetServerSidePropsType } from "next";
import Link from "next/link";
import { pageGuard } from "@/lib/access";
import { report } from "@/lib/report";
import { Facts, money, date } from "@/components/Records";
import Entry from "@/components/Entry";

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const denied = await pageGuard(context);
  if (denied) return denied;
  const { month, property } = context.query;
  const id = Number(property);
  const selected = Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : 0;
  return { props: { ...await report(String(month), selected), selected } };
}

const dollars = (amount: number) => money(amount / 100);

export default function Dashboard(p: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const { income, costs } = p.current;
  const capacity = p.totals.reduce((n,t) => n + t.capacity, 0);
  const used = p.totals.reduce((n,t) => n + t.occupied, 0);
  const peak = Math.max(1, ...p.trend.flatMap(t => [t.income, t.costs]));
  const outstanding = p.rent.reduce((n,t) => n + t.remaining, 0);
  return <main className="records portfolio">
    <header className="page-heading">
      <h1>Portfolio overview</h1>
      <form className="record-tools" key={p.month + p.selected}>
        <input type="month" name="month" aria-label="Report month" defaultValue={p.month} required />
        <select name="property" aria-label="Property" defaultValue={p.selected}>
          <option value="0">All properties</option>
          {p.options.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <button className="button-secondary">Apply</button>
      </form>
    </header>
    <div className="section-heading"><h2>{p.month}</h2>
      <a className="button-primary" href="#rent">Record payment</a>
    </div>
    <Facts items={[["Payments received", dollars(income)], ["Expenses", dollars(costs)],
      ["Net cash flow", dollars(income - costs)], ["Estimated rent outstanding", <a key="rent" href="#rent">{dollars(outstanding)}</a>]]} />
    <div className="profile-grid">
      <section id="analytics">
        <h2>Cash flow over 12 months</h2>
        <div className="cash-chart">
          {p.trend.map(t => <a key={t.period} href={"/signin?month=" + t.period + "&property=" + p.selected}
            title={t.period + " · Received " + dollars(t.income) + " · Spent " + dollars(t.costs)}>
            <span><i style={{height: t.income / peak * 100 + "%"}} /><i style={{height: t.costs / peak * 100 + "%"}} /></span>
            {t.period.slice(5)}
          </a>)}
        </div>
        <p className="chart-key">Payments <span>Expenses</span></p>
        <details><summary>Monthly figures</summary>
          {p.trend.map(t => <div className="record-line" key={t.period}><strong>{t.period}</strong>
            <span>{dollars(t.income)} &minus; {dollars(t.costs)} = {dollars(t.income - t.costs)}</span></div>)}
        </details>
        <h3>Expenses by category</h3>
        {p.categories.map(([category, amount]) => <div className="record-line" key={category}>{category}<strong>{dollars(amount)}</strong></div>)}
        {!p.categories.length && <p>No expenses this month.</p>}
      </section>
      <section>
        <h2>Occupancy today</h2>
        <strong>{used} of {capacity} units occupied {capacity > 0 && "(" + Math.round(100 * used / capacity) + "%)"}</strong>
        <p>{p.totals.reduce((n,t) => n + Math.max(0,t.capacity - t.occupied),0)} vacant units</p>
        <h3>Leases ending within 60 days</h3>
        {p.expiring.map(t => <Link className="record-line" key={t.id} href={"/tenants/" + t.id}>{t.name}<span>{date(t.end)}</span></Link>)}
        {!p.expiring.length && <p>No upcoming lease endings.</p>}
        <h3>Quick actions</h3>
        <Link className="button-secondary" href="/properties/add">+ Property</Link>{" "}
        <Link className="button-secondary" href="/tenants/add">+ Tenant</Link>
      </section>
    </div>
    <section className="table-panel" id="rent">
      <h2>Rent tracker · {p.month}</h2>
      <p>Full monthly rent from current lease terms, due on the first or the lease start date. No proration or credit carryover. Older payments use their receipt month.</p>
      <table className="data-table"><thead><tr>
        {["Tenant","Expected","Paid","Balance","Status","Action"].map(s => <th key={s}>{s}</th>)}
      </tr></thead><tbody>
        {p.rent.map(t => <tr key={t.id}>
          <td data-label="Tenant"><Link href={"/tenants/" + t.id}>{t.name}</Link><small>{t.property} · {t.unit}</small></td>
          <td data-label="Expected">{dollars(t.expected)}</td><td data-label="Paid">{dollars(t.paid)}</td>
          <td data-label="Balance">{dollars(t.remaining)}</td>
          <td data-label="Status" className={t.late ? "late" : ""}>{t.status}{t.late && t.paid > 0 ? " · overdue" : ""}</td>
          <td data-label="Action"><Entry key={p.month + "-" + t.paid} kind="payment" name={t.name} id={t.id}
            remaining={t.remaining} period={p.month} today={p.today} /></td>
        </tr>)}
      </tbody></table>
      {!p.rent.length && <p className="empty-state">No rent or payments for this month. <Link href="/tenants">Review leases</Link></p>}
    </section>
    <section className="table-panel">
      <h2>Property performance · {p.month}</h2>
      <table className="data-table"><thead><tr>
        {["Property","Occupied today","Received","Expenses","Net"].map(s => <th key={s}>{s}</th>)}
      </tr></thead><tbody>
        {p.totals.map(t => <tr key={t.id}>
          <td data-label="Property"><Link href={"/properties/" + t.id}>{t.name}</Link></td>
          <td data-label="Occupied today">{t.occupied} / {t.capacity}</td>
          <td data-label="Received">{dollars(t.income)}</td><td data-label="Expenses">{dollars(t.costs)}</td>
          <td data-label="Net">{dollars(t.income - t.costs)}</td>
        </tr>)}
      </tbody></table>
      {!p.totals.length && <Link href="/properties/add">Add your first property</Link>}
    </section>
  </main>;
}
