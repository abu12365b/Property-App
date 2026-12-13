import { useRouter } from "next/router";
import { useState } from "react";
import { currencies } from "@/lib/currency";

export function Codes() {
  return <>{Object.entries(currencies).map(([code, name]) => <option key={code} value={code}>{code} · {name}</option>)}</>;
}

export function Currency({ entity, id, value }: { entity: string; id: number; value: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return <label className="currency-field">Currency
    <select disabled={busy} value={value ?? ""} onChange={async e => {
      const currency = e.target.value;
      if (value && !confirm("Label this amount " + currency + "? This does not convert the amount or change other records.")) return;
      setBusy(true);
      setMessage("Saving...");
      try {
        const result = await fetch("/api/portfolio", { method: "POST",
          headers: { "Content-Type": "application/json", "X-Portfolio-Request": "1" },
          body: JSON.stringify({ kind: "currency", entity, id, currency }) });
        if (!result.ok) throw new Error();
        await router.replace(router.asPath, undefined, { scroll: false });
        setMessage("Currency saved.");
      } catch { setMessage("Could not update currency. Check the record and try again."); }
      finally { setBusy(false); }
    }}><option disabled value="">Choose currency</option><Codes /></select>
    <small role="status">{message}</small>
  </label>;
}
