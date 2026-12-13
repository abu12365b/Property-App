import { Codes } from "@/components/Currency";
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
  return { props: { ...await report(String(month), selected, String(context.query.currency)), selected } };
}



export default function Dashboard(p: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const monthName = new Date(p.month + "-01T00:00:00Z").toLocaleDateString("en-US", {
    month: "long", year: "numeric", timeZone: "UTC"
  });
  const dollars = (amount: number) => money(amount / 100, p.currency);
  const review = p.totals.reduce((n,t) => n + t.review, 0);
  const { income, costs } = p.current;
  const capacity = p.totals.reduce((n,t) => n + t.capacity, 0);
  const used = p.totals.reduce((n,t) => n + t.occupied, 0);
  const peak = Math.max(1, ...p.trend.flatMap(t => [t.income, t.costs]));
  const outstanding = p.rent.reduce((n,t) => n + t.remaining, 0);
  return <main className="records portfolio">
    <header className="page-heading">
      <h1>Overview</h1>
      <div className="task-actions">
        <Link className="button-primary" href={"/payments/add?month=" + p.month}>Record payment</Link>
        <Link className="button-secondary" href={p.selected ? "/expenses/add?property=" + p.selected : "/expenses/add"}>Record expense</Link>
        <Link className="button-secondary" href={p.selected ? "/tenants/add?property=" + p.selected : "/tenants/add"}>Add tenant</Link>
        <Link className="button-secondary" href="/properties/add">Add property</Link>
      </div>
      <form className="record-tools" key={p.month + p.selected + p.currency}>
        <label>Month<input type="month" name="month" aria-label="Report month" defaultValue={p.month} required /></label>
        <label>Property<select name="property" aria-label="Property" defaultValue={p.selected}>
          <option value="0">All properties</option>
          {p.options.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select></label>
        <label>Currency<select name="currency" aria-label="Report currency" defaultValue={p.currency}><Codes /></select></label>
        <button className="button-secondary">Show report</button>
      </form>
    </header>
    {(p.missing.tenants + p.missing.payments + p.missing.expenses > 0) && <p className="review-note">
      <strong>Some amounts are missing a currency.</strong> Choose one to include them in your totals.
      <span className="review-links">
        {p.missing.tenants > 0 && <Link href="/tenants?missing=1">Review tenants ({p.missing.tenants})</Link>}
        {p.missing.payments > 0 && <Link href="/payments?missing=1">Review payments ({p.missing.payments})</Link>}
        {p.missing.expenses > 0 && <Link href="/expenses?missing=1">Review expenses ({p.missing.expenses})</Link>}
      </span>
    </p>}
    <div className="section-heading"><h2>{monthName} &middot; {p.currency}</h2>
      <a className="button-primary" href="#rent">See rent balances</a>
    </div>
    <Facts items={[["Payments received", dollars(income)], ["Expenses", dollars(costs)],
      ["Net cash flow", dollars(income - costs)], ["Estimated rent outstanding", <a key="rent" href="#rent">{dollars(outstanding)}</a>]]} />
    <div className="profile-grid">
      <section id="analytics">
        <h2>Cash flow over 12 months</h2>
        <div className="cash-chart">
          {p.trend.map(t => <a key={t.period} href={"/signin?month=" + t.period + "&property=" + p.selected + "&currency=" + p.currency}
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
        <strong>{used} of {capacity} confirmed occupied {capacity > 0 && "(" + Math.round(100 * used / capacity) + "%)"}</strong>
        <p>{p.totals.reduce((n,t) => n + Math.max(0,t.capacity - t.occupied - t.review),0)} units without an active assignment</p>
        {review > 0 && <details className="review-note">
          <summary>Check {review} units</summary>
          <p>These units have a past lease end date or an unclear tenant status. Open a property to check the tenant details.</p>
          {p.totals.filter(t => t.review).map(t => <Link className="record-line" key={t.id} href={"/properties/" + t.id}>{t.name} ({t.review}) &rarr;</Link>)}
        </details>}
        <h3>Leases ending within 60 days</h3>
        {p.expiring.map(t => <Link className="record-line" key={t.id} href={"/tenants/" + t.id}>{t.name}<span>{date(t.end)}</span></Link>)}
        {!p.expiring.length && <p>No upcoming lease endings.</p>}

      </section>
    </div>
    <section className="table-panel" id="rent">
      <h2>Rent tracker &middot; {monthName}</h2>
      <p>Rent is due on the first of the month or the lease start date. Estimates use a full month of rent and exclude past credits.</p>
      <table className="data-table"><thead><tr>
        {["Tenant","Expected","Paid","Balance","Status","Action"].map(s => <th key={s}>{s}</th>)}
      </tr></thead><tbody>
        {p.rent.map(t => <tr key={t.id}>
          <td data-label="Tenant"><Link href={"/tenants/" + t.id}>{t.name}</Link><small>{t.property} · {t.unit}</small></td>
          <td data-label="Expected">{dollars(t.expected)}</td><td data-label="Paid">{dollars(t.paid)}</td>
          <td data-label="Balance">{dollars(t.remaining)}</td>
          <td data-label="Status" className={t.late ? "late" : ""}>{t.status}{t.late && t.paid > 0 ? " · overdue" : ""}</td>
          <td data-label="Action"><Entry key={p.month + "-" + t.paid} kind="payment" currency={p.currency} name={t.name} id={t.id}
            remaining={t.remaining} period={p.month} today={p.today} /></td>
        </tr>)}
      </tbody></table>
      {!p.rent.length && <p className="empty-state">No rent or payments for this month. <Link href="/tenants">Review leases</Link></p>}
    </section>
    <section className="table-panel">
      <h2>Property performance &middot; {monthName}</h2>
      <table className="data-table"><thead><tr>
        {["Property","Occupied today","Received","Expenses","Net"].map(s => <th key={s}>{s}</th>)}
      </tr></thead><tbody>
        {p.totals.map(t => <tr key={t.id}>
          <td data-label="Property"><Link href={"/properties/" + t.id}>{t.name}</Link></td>
          <td data-label="Occupied today">{t.occupied} / {t.capacity}{t.review > 0 && <small>{t.review} to review</small>}</td>
          <td data-label="Received">{dollars(t.income)}</td><td data-label="Expenses">{dollars(t.costs)}</td>
          <td data-label="Net">{dollars(t.income - t.costs)}</td>
        </tr>)}
      </tbody></table>
      {!p.totals.length && <Link href="/properties/add">Add your first property</Link>}
    </section>
  </main>;
}
