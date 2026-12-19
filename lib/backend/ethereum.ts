/* eslint-disable @typescript-eslint/no-explicit-any */
import { createPublicClient, http, isAddress as viemIsAddress, decodeFunctionData, erc20Abi, numberToHex } from "viem";
import { mainnet } from "viem/chains";
import { ApiError, Tx, cached, limiter, rpcUrl } from "./core";
const run = limiter(5);
const client = () => createPublicClient({ chain: mainnet, transport: http(rpcUrl("ethereum"), { timeout: 10_000, retryCount: 2 }) });
const TOKENS: Record<string, [string, number]> = {
  "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48": ["USDC", 6],
  "0xdac17f958d2ee523a2206206994597c13d831ec7": ["USDT", 6],
  "0x6b175474e89094c44da98b954eedeac495271d0f": ["DAI", 18],
};
export const isAddress = (s: string) => viemIsAddress(s);
export const isHash = (s: string) => /^0x[0-9a-fA-F]{64}$/.test(s);

export function normalize(t: any, status: Tx["status"], time: bigint | null, finality: string): Tx {
  const token = t.to ? TOKENS[t.to.toLowerCase()] : undefined;
  let call: { to: string; value: bigint } | undefined;
  if (token) try {
    const d = decodeFunctionData({ abi: erc20Abi, data: t.input });
    if (d.functionName === "transfer") call = { to: d.args[0], value: d.args[1] };
  } catch { /* not an ERC-20 call */ }
  const plain = t.input === "0x" && t.to;
  return {
    id: `ethereum:${t.hash}:0`, chain: "ethereum", network: "mainnet", transactionId: t.hash,
    blockOrSlot: String(t.blockNumber ?? ""), from: t.from, to: call?.to ?? t.to ?? null,
    amountAtomic: String(call?.value ?? t.value), decimals: call ? token![1] : 18, symbol: call ? token![0] : "ETH",
    type: call ? "token_transfer" : plain ? "transfer" : "contract_call", status, finality,
    timestamp: time ? new Date(Number(time) * 1000).toISOString() : null, observedAt: new Date().toISOString(),
    explorerUrl: `https://etherscan.io/tx/${t.hash}`,
  };
}
export const recent = () => cached("eth:recent", 8_000, () => run(async () => {
  const c = client();
  const block = await c.getBlock({ includeTransactions: true });
  const receipts: any[] = await c.request({ method: "eth_getBlockReceipts", params: [numberToHex(block.number)] } as any)
    .then((r: any) => r ?? []).catch(() => []);
  const status = new Map(receipts.map((r) => [r.transactionHash, r.status === "0x1" ? "success" : "failed"] as const));
  return block.transactions.slice(-150).reverse().map((t) => normalize(t, status.get(t.hash) ?? "unknown", block.timestamp, "latest, may reorg"));
}));
export const metrics = () => cached("eth:metrics", 12_000, () => run(async () => {
  const c = client();
  const tip = await c.getBlock();
  const old = await c.getBlock({ blockNumber: tip.number - 20n });
  const interval = Number(tip.timestamp - old.timestamp) / 20;
  return { latest: String(tip.number), tps: interval ? tip.transactions.length / interval : null, blockIntervalSec: interval };
}));
export const detail = (id: string) => cached(`eth:tx:${id}`, 10_000, () => run(async () => {
  const c = client(), hash = id as `0x${string}`;
  const t = await c.getTransaction({ hash }).catch((e: Error) => {
    if (e.name === "TransactionNotFoundError") throw new ApiError(404, "Transaction not found");
    throw e;
  });
  if (t.blockNumber === null) return [normalize(t, "unknown", null, "pending")];
  const [r, block, tip] = await Promise.all([c.getTransactionReceipt({ hash }).catch(() => null),
    c.getBlock({ blockNumber: t.blockNumber }), c.getBlockNumber()]);
  return [normalize(t, !r ? "unknown" : r.status === "success" ? "success" : "failed", block.timestamp, `${tip - t.blockNumber + 1n} confirmations`)];
}));
export const balance = (a: string) => cached(`eth:bal:${a}`, 10_000, () => run(async () =>
  ({ balanceAtomic: String(await client().getBalance({ address: a as `0x${string}` })), decimals: 18, symbol: "ETH" })));

export const history = (a: string, limit: number, cursor?: string) => cached(`eth:h:${a}:${limit}:${cursor}`, 15_000, () => run(async () => {
  let keys: { f?: string | null; t?: string | null } = {};
  if (cursor) try { keys = JSON.parse(Buffer.from(cursor, "base64url").toString()); } catch { throw new ApiError(400, "Invalid cursor"); }
  const c = client();
  const page = (side: "fromAddress" | "toAddress", pageKey?: string | null): Promise<any> => pageKey === null
    ? Promise.resolve({ transfers: [] })
    : c.request({ method: "alchemy_getAssetTransfers", params: [{ [side]: a, category: ["external", "erc20"], order: "desc",
        withMetadata: true, maxCount: numberToHex(Math.max(1, Math.floor(limit / 2))), ...(pageKey ? { pageKey } : {}) }] } as any);
  const [out, inc] = await Promise.all([page("fromAddress", keys.f), page("toAddress", keys.t)]);
  const items = [...new Map([...out.transfers, ...inc.transfers].map((x: any) => [x.uniqueId, x])).values()].map((x: any): Tx => {
    const token = TOKENS[x.rawContract.address?.toLowerCase() ?? ""], eth = x.category === "external";
    return {
      id: `ethereum:${x.uniqueId}`, chain: "ethereum", network: "mainnet", transactionId: x.hash,
      blockOrSlot: String(BigInt(x.blockNum)), from: x.from, to: x.to,
      amountAtomic: x.rawContract.value ? String(BigInt(x.rawContract.value)) : null,
      decimals: x.rawContract.decimal ? Number(x.rawContract.decimal) : null,
      symbol: eth ? "ETH" : token?.[0] ?? null, type: eth ? "transfer" : "token_transfer", status: "success", finality: "included",
      timestamp: x.metadata?.blockTimestamp ?? null, observedAt: new Date().toISOString(), explorerUrl: `https://etherscan.io/tx/${x.hash}`,
    };
  }).sort((x, y) => Number(y.blockOrSlot) - Number(x.blockOrSlot));
  const next = { f: out.pageKey ?? null, t: inc.pageKey ?? null };
  return { items, nextCursor: next.f || next.t ? Buffer.from(JSON.stringify(next)).toString("base64url") : null };
}));
