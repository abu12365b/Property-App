import { whole } from "@/lib/currency";
import { useState } from "react";
import { useRouter } from "next/router";

type EntryProps = { id: number; kind: "payment"; currency: string; period: string; today: string; remaining?: number; name?: string }
  | { id: number; kind: "unit" };

export default function Entry(props: EntryProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState("");
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const token = requestId || crypto.randomUUID();
    setRequestId(token);
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/portfolio", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Portfolio-Request": "1" },
        body: JSON.stringify({ ...data, kind: props.kind, id: props.id, requestId: token })
      });
      if (!response.ok) {
        setError((await response.json()).error);
        return;
      }
      if (props.kind === "payment") {
        const result = await response.json();
        await router.replace("/payments/" + result.id + "?saved=1");
        return;
      }
      await router.replace(router.asPath, undefined, { scroll: false });
      setSaved(true);
      form.reset();
      form.closest("details")?.removeAttribute("open");
      setRequestId("");
    } catch { setError("Check your records before retrying. The save could not be confirmed."); }
    finally { setBusy(false); }
  }
  const form = <form className="entry-form" onSubmit={save}>
      {props.kind === "unit" ? <label>Unit number<input name="number" maxLength={64} required /></label> : <>
        {props.name && <strong>{props.name}</strong>}
        <input type="hidden" name="currency" value={props.currency} />
        <label>Amount received ({props.currency})<input type="number" step={whole(props.currency) ? "1" : "0.01"} min={whole(props.currency) ? "1" : "0.01"} name="amount"
          defaultValue={props.remaining ? (props.remaining / 100).toFixed(2) : ""} required /></label>
        <label>Date you received the money<input type="date" name="date" defaultValue={props.today} max={props.today} required /></label>
        <label>Which month is this rent for?<input type="month" name="period" defaultValue={props.period} required /></label>
        <label>How did they pay?<select name="method" required defaultValue=""><option value="">Choose payment method</option>{["Transfer","Cash","Cheque","Card","Other"].map(m => <option key={m}>{m}</option>)}</select></label>
      </>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="button-primary">{busy ? "Saving..." : props.kind === "payment" ? "Save payment" : "Save unit"}</button>
    </form>;
  if (props.kind === "payment" && !props.name) return form;
  return <>
    <details className="entry">
      <summary>{props.kind === "unit" ? "+ Name a vacant unit" : "Record payment"}</summary>
      {form}
    </details>
    {saved && <p role="status">Unit saved.</p>}
  </>;
}
