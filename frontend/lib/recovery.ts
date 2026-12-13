import { createClient } from "@supabase/supabase-js";

// Only the PKCE verifier needs to survive opening the email in another tab.
// Keep the recovery session in memory, separate from the portfolio cookies.
export function recoveryClient() {
  const storageKey = "property-password-reset";
  const memory = new Map<string, string>();
  const verifier = storageKey + "-code-verifier";
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: {
      flowType: "pkce",
      storageKey,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storage: {
        getItem: key => key === verifier ? localStorage.getItem(key) : memory.get(key) ?? null,
        setItem(key, value) {
          if (key === verifier) localStorage.setItem(key, value);
          else memory.set(key, value);
        },
        removeItem(key) {
          if (key === verifier) localStorage.removeItem(key);
          else memory.delete(key);
        },
      },
    },
  });
}
