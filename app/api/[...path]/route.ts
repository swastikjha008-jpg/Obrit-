import { z } from "zod";
import { ApiError, Chain, Tx, rateLimit } from "../../../lib/backend/core";
import * as solana from "../../../lib/backend/solana";
import * as ethereum from "../../../lib/backend/ethereum";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const chains = { solana, ethereum };
const names: Chain[] = ["solana", "ethereum"];
const Query = z.object({ chain: z.enum(["all", "solana", "ethereum"]).default("all"),
  limit: z.coerce.number().int().min(1).max(50).default(20), cursor: z.string().max(600).optional() });
const chainOf = (s?: string): Chain => {
  if (s !== "solana" && s !== "ethereum") throw new ApiError(400, "Unsupported chain");
  return s;
};
const probe = () => Promise.all(names.map(async (chain) =>
  ({ chain, available: await chains[chain].metrics().then(() => true, () => false) })));

async function handle(path: string[], params: URLSearchParams) {
  const q = Query.safeParse(Object.fromEntries(params));
  if (!q.success) throw new ApiError(400, "Invalid query parameters");
  const { limit, cursor, chain: filter } = q.data;
  const [root, a, b, c] = path;
  if (path.length > 4) throw new ApiError(404, "Not found");
  if (root === "health" && !a) {
    const providers = await probe();
    return { status: providers.every((p) => p.available) ? "ok" : "degraded", providers };
  }
  if (root === "networks" && !a) return { networks: await probe() };
  if (root === "networks" && b === "metrics" && !c) return { chain: chainOf(a), ...(await chains[chainOf(a)].metrics()) };
  if (root === "transactions" && !a) {
    const wanted = filter === "all" ? names : [filter];
    const results = await Promise.allSettled(wanted.map((n) => chains[n].recent()));
    if (results.every((r) => r.status === "rejected")) throw (results[0] as PromiseRejectedResult).reason;
    const all = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
      .sort((x, y) => (y.timestamp ?? "").localeCompare(x.timestamp ?? ""));
    const offset = z.coerce.number().int().min(0).max(300).safeParse(cursor ?? 0);
    if (!offset.success) throw new ApiError(400, "Invalid cursor");
    const end = offset.data + limit;
    return { items: z.array(Tx).parse(all.slice(offset.data, end)), nextCursor: end < all.length ? String(end) : null,
      sampled: true, unavailable: wanted.filter((_, i) => results[i]!.status === "rejected") };
  }
  if (root === "transactions" && a && b && !c) {
    const p = chains[chainOf(a)];
    if (!(a === "solana" ? solana.isSignature(b) : ethereum.isHash(b))) throw new ApiError(400, "Invalid transaction id");
    return { events: z.array(Tx).parse(await p.detail(b)) };
  }
  if (root === "wallets" && a && b && (!c || c === "transactions")) {
    const p = chains[chainOf(a)];
    if (!p.isAddress(b)) throw new ApiError(400, "Invalid address");
    if (!c) return { chain: a, address: b, ...(await p.balance(b)) };
    const h = await p.history(b, limit, cursor);
    return { ...h, items: z.array(Tx).parse(h.items) };
  }
  throw new ApiError(404, "Not found");
}
export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const headers = { "cache-control": "no-store" };
  try {
    rateLimit(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local");
    const data = await handle((await ctx.params).path, new URL(req.url).searchParams);
    return Response.json({ data, fetchedAt: new Date().toISOString() }, { headers });
  } catch (e) {
    const known = e instanceof ApiError;
    return Response.json({ error: known ? e.message : "Upstream request failed", fetchedAt: new Date().toISOString() },
      { status: known ? e.status : 502, headers });
  }
}
