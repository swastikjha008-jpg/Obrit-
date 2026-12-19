/* eslint-disable @typescript-eslint/no-explicit-any */
import { ApiError, Tx, cached, limiter, rpcUrl, base58Bytes } from "./core";
const run = limiter(4);
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKENS: Record<string, string> = {
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: "USDC",
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: "USDT",
};
export const isAddress = (s: string) => s.length >= 32 && s.length <= 44 && base58Bytes(s) === 32;
export const isSignature = (s: string) => s.length >= 64 && s.length <= 88 && base58Bytes(s) === 64;
// Keeps integers above 2^53 exact as strings (Node 22+).
export const parseJson = (text: string) => JSON.parse(text, ((_k: string, v: unknown, c?: { source?: string }) =>
  typeof v === "number" && !Number.isSafeInteger(v) && /^\d+$/.test(c?.source ?? "") ? c!.source : v) as any);

function rpc(method: string, params: unknown[] = []): Promise<any> {
  const url = rpcUrl("solana");
  return run(async () => {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (!res.ok) throw new ApiError(res.status === 429 ? 429 : 502, "Solana provider request failed");
    const body = parseJson(await res.text());
    if (body.error) throw new ApiError(502, "Solana provider returned an error");
    return body.result;
  });
}
const opts = { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" };

export function normalize(raw: any, slot: number, time: number | null, finality = "confirmed"): Tx[] {
  const sig: string = raw.transaction.signatures[0];
  const msg = raw.transaction.message;
  const keys: string[] = msg.accountKeys.map((k: any) => k.pubkey ?? k);
  const tokens = new Map<string, any>();
  for (const b of [...(raw.meta?.preTokenBalances ?? []), ...(raw.meta?.postTokenBalances ?? [])]) tokens.set(keys[b.accountIndex]!, b);
  const base = {
    chain: "solana" as const, network: "mainnet-beta", transactionId: sig, blockOrSlot: String(slot), finality,
    status: !raw.meta ? "unknown" as const : raw.meta.err ? "failed" as const : "success" as const,
    timestamp: time ? new Date(time * 1000).toISOString() : null, observedAt: new Date().toISOString(),
    explorerUrl: `https://solscan.io/tx/${sig}`,
  };
  const all = [...msg.instructions, ...(raw.meta?.innerInstructions ?? []).flatMap((i: any) => i.instructions)];
  const out: Tx[] = [];
  all.forEach((ix: any, n) => {
    const p = ix.parsed, info = p?.info;
    if (!info || !["transfer", "transferChecked"].includes(p.type)) return;
    if (ix.program === "system") {
      out.push({ ...base, id: `solana:${sig}:${n}`, type: "transfer", from: info.source, to: info.destination,
        amountAtomic: String(info.lamports), decimals: 9, symbol: "SOL" });
    } else if (ix.program?.startsWith("spl-token")) {
      const src = tokens.get(info.source), dst = tokens.get(info.destination);
      const mint: string | undefined = info.mint ?? src?.mint ?? dst?.mint;
      out.push({ ...base, id: `solana:${sig}:${n}`, type: "token_transfer", from: src?.owner ?? null, to: dst?.owner ?? null,
        amountAtomic: info.tokenAmount?.amount ?? String(info.amount),
        decimals: info.tokenAmount?.decimals ?? src?.uiTokenAmount.decimals ?? null, symbol: TOKENS[mint ?? ""] ?? null });
    }
  });
  if (!out.length) out.push({ ...base, id: `solana:${sig}:0`, type: "program_interaction", from: keys[0] ?? null, to: null,
    amountAtomic: null, decimals: null, symbol: null });
  return out.slice(0, 10);
}
async function recentBlockEvents(): Promise<Tx[]> {
  const commitment = "finalized";
  const tip: number = await rpc("getSlot", [{ commitment }]);
  const slots: number[] = await rpc("getBlocks", [Math.max(0, tip - 32), tip, { commitment }]);
  for (const slot of slots.slice(-2).reverse()) {
    const block = await rpc("getBlock", [slot, {
      ...opts, commitment, rewards: false, transactionDetails: "full",
    }]);
    if (!block?.transactions) continue;
    const events = block.transactions
      .filter((t: any) => !t.transaction.message.instructions.some((i: any) => i.programId === "Vote111111111111111111111111111111111111111"))
      .slice(0, 100).flatMap((t: any) => normalize(t, slot, block.blockTime, commitment)).slice(0, 150) as Tx[];
    if (events.length) return events;
  }
  return [];
}

export const recent = () => cached("sol:recent", 5_000, async () => {
  try {
    const events = await recentBlockEvents();
    if (events.length) return events;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 429 || error.status === 503)) throw error;
  }

  // Full blocks may be unavailable from the configured provider. Keep a bounded
  // sample of SPL Token transactions using the same provider.
  const signatures: { signature: string }[] = await rpc("getSignaturesForAddress", [
    TOKEN_PROGRAM, { commitment: "confirmed", limit: 8 },
  ]);
  const results = await Promise.allSettled(signatures.slice(0, 8).map(({ signature }) => detail(signature)));
  const events = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  if (!events.length && results.length) throw new ApiError(502, "Solana transaction details unavailable");
  return events;
});
export const metrics = () => cached("sol:metrics", 15_000, async () => {
  const [slot, samples] = await Promise.all([rpc("getSlot", [{ commitment: "confirmed" }]), rpc("getRecentPerformanceSamples", [5])]);
  const sum = (k: string) => samples.reduce((a: number, s: any) => a + Number(s[k] ?? 0), 0);
  const secs = sum("samplePeriodSecs"), slots = sum("numSlots");
  return { latest: String(slot), tps: secs ? sum("numNonVoteTransactions") / secs : null, blockIntervalSec: slots ? secs / slots : null };
});
export async function detail(sig: string) {
  const t = await cached(`sol:tx:${sig}`, 10_000, () => rpc("getTransaction", [sig, opts]));
  if (!t) throw new ApiError(404, "Transaction not found");
  return normalize(t, t.slot, t.blockTime);
}
export const balance = (a: string) => cached(`sol:bal:${a}`, 10_000, async () => {
  const r = await rpc("getBalance", [a, { commitment: "confirmed" }]);
  return { balanceAtomic: String(r.value), decimals: 9, symbol: "SOL" };
});
export const history = (a: string, limit: number, before?: string) => cached(`sol:h:${a}:${limit}:${before}`, 10_000, async () => {
  if (before && !isSignature(before)) throw new ApiError(400, "Invalid cursor");
  const sigs: any[] = await rpc("getSignaturesForAddress", [a, { limit, before, commitment: "confirmed" }]);
  const txs = await Promise.all(sigs.map((s) => detail(s.signature)));
  return { items: txs.flat(), nextCursor: sigs.length === limit ? (sigs.at(-1).signature as string) : null };
});
