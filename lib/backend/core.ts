import { z } from "zod";
export type Chain = "solana" | "ethereum";
export const Tx = z.object({
  id: z.string(), chain: z.enum(["solana", "ethereum"]), network: z.string(), transactionId: z.string(),
  blockOrSlot: z.string(), from: z.string().nullable(), to: z.string().nullable(),
  amountAtomic: z.string().regex(/^\d+$/).nullable(), decimals: z.number().int().min(0).max(255).nullable(), symbol: z.string().nullable(),
  type: z.enum(["transfer", "token_transfer", "contract_call", "program_interaction", "unknown"]),
  status: z.enum(["success", "failed", "unknown"]), finality: z.string(),
  timestamp: z.string().nullable(), observedAt: z.string(), explorerUrl: z.string().url(),
});
export type Tx = z.infer<typeof Tx>;
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function rpcUrl(chain: Chain) {
  const name = chain === "solana" ? "SOLANA_RPC_URL" : "ETHEREUM_RPC_URL";
  const url = process.env[name];
  if (!url || url.includes("YOUR_") || URL.parse(url)?.protocol !== "https:") {
    throw new ApiError(503, `${name} is not configured`);
  }
  return url;
}
export function configuredNetworks(): Chain[] {
  const chains: Chain[] = ["solana", "ethereum"];
  return chains.filter((chain) => {
    try { rpcUrl(chain); return true; }
    catch { return false; }
  });
}

const store = new Map<string, { until: number; value: Promise<unknown> }>();
/** Bounded TTL cache. Concurrent callers share one promise; failures are evicted. */
export function cached<T>(key: string, ms: number, load: () => Promise<T>, max = 500): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.until > Date.now()) return hit.value as Promise<T>;
  const value = load();
  store.delete(key);
  store.set(key, { until: Date.now() + ms, value });
  while (store.size > max) store.delete(store.keys().next().value!);
  value.catch(() => { if (store.get(key)?.value === value) store.delete(key); });
  return value;
}
export function limiter(max: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    if (active < max) active++;
    else {
      if (queue.length >= 100) throw new ApiError(503, "Server busy");
      await new Promise<void>((r) => queue.push(r));
    }
    try { return await fn(); }
    finally { const next = queue.shift(); if (next) next(); else active--; }
  };
}
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(ip: string, max = 60) {
  const now = Date.now();
  let h = hits.get(ip);
  if (!h || h.reset < now) hits.set(ip, (h = { n: 0, reset: now + 60_000 }));
  if (hits.size > 5000) hits.delete(hits.keys().next().value!);
  if (++h.n > max) throw new ApiError(429, "Too many requests");
}
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function base58Bytes(s: string) {
  let n = 0n;
  for (const c of s) {
    const i = B58.indexOf(c);
    if (i < 0) return -1;
    n = n * 58n + BigInt(i);
  }
  const zeros = s.length - s.replace(/^1+/, "").length;
  return zeros + (n ? Math.ceil(n.toString(16).length / 2) : 0);
}
