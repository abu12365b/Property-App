import { useRouter } from "next/router";
import Link from "next/link";
import { useState, type ReactNode } from "react";

export { money } from "@/lib/currency";
export const date = (value: string) => new Date(value).toLocaleDateString("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
});
export const statuses = ["active", "pending", "inactive", "moved_out", "evicted"];
export const label = (text: string) => text.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());

export function Status({ id, name, value, onSave }: {
  id: number; name: string; value: string; onSave: (status: string) => void
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function update(status: string) {
    if (!window.confirm("Change " + name + " to " + label(status) + "?")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/tenants/" + id + "/status", {
        method: "PATCH", headers: { "Content-Type": "application/json", "X-Portfolio-Request": "1" },
        body: JSON.stringify({ status })
      });
      if (!response.ok) throw new Error();
      onSave(status);
      setMessage("Saved");
    } catch {
      setMessage("Could not save. Try again.");
    } finally { setBusy(false); }
  }
  return <div>
    <select className="status-picker" data-state={value} aria-label={"Status for " + name}
      disabled={busy} value={value} onChange={e => update(e.target.value)}>
      {!statuses.includes(value) && <option value={value}>{label(value)}</option>}
      {statuses.map(s => <option key={s} value={s}>{label(s)}</option>)}
    </select>
    <small role="status">{busy ? "Saving..." : message}</small>
  </div>;
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return <dl className="facts">{items.map(([title, value]) =>
    <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>;
}

export function Profile({ section, title, subtitle, edit, children }: {
  section: string; title: string; subtitle: ReactNode; edit?: string; children: ReactNode
}) {
  const { query } = useRouter();
  return <main className="records">
    {query.saved === "1" && <p className="saved-note" role="status">{section === "tenants" ? "Tenant added." : section === "expenses" ? "Expense saved." : "Payment saved."}</p>}
    <Link className="back" href={"/" + section}>&larr; {label(section)}</Link>
    <header className="page-heading">
      <div><h1>{title}</h1><div className="page-description">{subtitle}</div></div>
      {edit && <Link className="button-primary" href={edit}>Edit {section === "properties" ? "property" : "tenant"}</Link>}
    </header>
    {children}
  </main>;
}

export function Directory<T extends { id: number }>({ title, rows, columns, search, placeholder, filter, summary, action }: {
  title: string; rows: T[]; columns: [string, (row: T) => ReactNode][];
  search: (row: T) => string; placeholder: string;
  filter: [string, (row: T) => string]; summary: (rows: T[]) => [string, ReactNode][];
  action?: ReactNode;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(router.query.missing === "1" ? "unassigned" : "");
  const [choice, setChoice] = useState("");
  const [page, setPage] = useState(0);
  const [field, getValue] = filter;
  const options = Array.from(new Set(rows.map(getValue))).sort();
  const matches = rows.filter(row => (!choice || getValue(row) === choice) &&
    search(row).toLowerCase().includes(query.trim().toLowerCase()));
  const start = Math.min(page, Math.max(0, Math.ceil(matches.length / 20) - 1)) * 20;
  return <main className="records">
    <header className="page-heading"><h1>{title}</h1>{action}</header>
    <Facts items={summary(matches)} />
    <section className="table-panel">
      <div className="record-tools">
        <input type="search" className="search-input" aria-label={placeholder} placeholder={placeholder}
          value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} />
        <select aria-label={"Filter by " + field} value={choice} onChange={e => { setChoice(e.target.value); setPage(0); }}>
          <option value="">All {field}</option>
          {Array.from(new Set([...options, choice])).filter(Boolean).map(s => <option key={s} value={s}>{label(s)}</option>)}
        </select>
        {(query || choice) && <button onClick={() => { setChoice(""); setQuery(""); setPage(0); }}>Clear filters</button>}
      </div>
      {matches.length ? <table className="data-table" aria-label={title}>
        <thead><tr>{columns.map(([key]) => <th key={key} scope="col">{key}</th>)}</tr></thead>
        <tbody>{matches.slice(start, start + 20).map(row => <tr key={row.id}>
          {columns.map(([key, render]) => <td key={key} data-label={key}>{render(row)}</td>)}
        </tr>)}</tbody>
      </table> : <p className="empty-state">{rows.length ? "No matches. Try another search or clear the filters." : "No records yet."}</p>}
      <div className="record-tools">
        <span role="status">{matches.length ? (start + 1) + "–" + Math.min(start + 20, matches.length) : 0} of {matches.length} results</span>
        {matches.length > 20 && <>
          <button disabled={!start} onClick={() => setPage(start / 20 - 1)}>Previous</button>
          <button disabled={start + 20 >= matches.length} onClick={() => setPage(start / 20 + 1)}>Next</button>
        </>}
      </div>
    </section>
  </main>;
}
