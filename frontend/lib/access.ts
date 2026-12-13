import { createPagesServerClient } from "@supabase/auth-helpers-nextjs";
import type { GetServerSidePropsContext, NextApiRequest, NextApiResponse } from "next";

type Context = GetServerSidePropsContext | { req: NextApiRequest; res: NextApiResponse };

async function access(context: Context) {
  context.res.setHeader("Cache-Control", "private, no-store");
  try {
    const client = createPagesServerClient(context);
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return 401;
    const managers = process.env.PORTFOLIO_MANAGER_IDS?.split(",").map(id => id.trim());
    return managers?.includes(data.user.id) ? 200 : 403;
  } catch {
    return 503;
  }
}

export async function pageGuard(context: GetServerSidePropsContext) {
  const status = await access(context);
  if (status === 200) return null;
  const destination = status === 401 ? "/" : "/?access=denied";
  return { redirect: { destination, permanent: false as const } };
}

export async function protectedPage(context: GetServerSidePropsContext) {
  return (await pageGuard(context)) ?? { props: {} };
}

export async function apiGuard(req: NextApiRequest, res: NextApiResponse) {
  const status = await access({ req, res });
  if (status !== 200) {
    res.status(status).json({ error: "Portfolio access required." });
    return false;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    const source = req.headers["sec-fetch-site"];
    if ((source && source !== "same-origin") || req.headers["x-portfolio-request"] !== "1") {
      res.status(403).json({ error: "Invalid request source." });
      return false;
    }
    if (req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
      res.status(415).json({ error: "Expected JSON." });
      return false;
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) ||
        Object.values(req.body).some(value => value !== null && typeof value === "object")) {
      res.status(400).json({ error: "Invalid record." });
      return false;
    }
  }
  return true;
}
