import type { Tx } from "@/lib/backend/core";
import { shortAddress, type Network, type NetworkStats, type Transaction, type Wallet } from "./types";

export interface FeedResponse {
  items: Tx[];
  nextCursor: string | null;
  unavailable: Network[];
}

export interface MetricsResponse {
  latest: string;
  tps: number | null;
  blockIntervalSec: number | null;
}

export interface BalanceResponse {
  balanceAtomic: string;
  decimals: number;
  symbol: string;
}

export async function fetchOrbit<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch("/api/" + path, { signal, cache: "no-store" });
  const envelope = await response.json() as { data?: T; error?: string };
  if (!response.ok || envelope.data === undefined) {
    throw new Error(envelope.error ?? "Could not load blockchain data.");
  }
  return envelope.data;
}

export function formatAtomic(atomic: string, decimals: number) {
  const digits = atomic.replace(/^0+(?=\d)/, "").padStart(decimals + 1, "0");
  const whole = (decimals ? digits.slice(0, -decimals) : digits).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fraction = decimals ? digits.slice(-decimals).replace(/0+$/, "") : "";
  return fraction ? whole + "." + fraction : whole;
}

const transactionLabels = {
  transfer: "Transfer",
  token_transfer: "Token transfer",
  contract_call: "Contract call",
  program_interaction: "Program interaction",
  unknown: "Unknown",
} as const;

export function liveAddress(network: Network, address: string) {
  return network === "ethereum" ? address.toLowerCase() : address;
}

export function liveTransaction(tx: Tx): Transaction {
  const amount = tx.amountAtomic !== null && tx.decimals !== null
    ? formatAtomic(tx.amountAtomic, tx.decimals)
    : null;
  return {
    id: tx.id,
    hash: tx.transactionId,
    network: tx.chain,
    type: transactionLabels[tx.type],
    from: tx.from && liveAddress(tx.chain, tx.from),
    to: tx.to && liveAddress(tx.chain, tx.to),
    amount: null,
    displayAmount: amount,
    symbol: tx.symbol,
    status: tx.status,
    timestamp: tx.timestamp,
    explorerUrl: tx.explorerUrl,
  };
}

export function liveStats(metrics: MetricsResponse): NetworkStats {
  return { tps: metrics.tps, height: metrics.latest, interval: metrics.blockIntervalSec };
}

export function addressNetwork(address: string): Network | undefined {
  if (/^0x[\da-f]{40}$/i.test(address)) return "ethereum";
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) return "solana";
}

export function liveWallet(network: Network, address: string): Wallet {
  address = liveAddress(network, address);
  let seed = 2166136261;
  for (const character of address) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  const angle = (seed >>> 0) / 4294967296 * 2 * Math.PI;
  const radius = 1.2 + ((seed >>> 12) % 100) / 100 * 2.45;
  return {
    address,
    network,
    name: shortAddress(address, 8, 5),
    kind: "address",
    balance: null,
    position: [Math.cos(angle) * radius, ((seed >>> 16) % 100) / 160 - 0.3, Math.sin(angle) * radius],
  };
}

export function walletsFromFeed(transactions: readonly Transaction[]) {
  const wallets = new Map<string, Wallet>();
  const count = { solana: 0, ethereum: 0 };
  for (const tx of transactions) {
    for (const address of [tx.from, tx.to]) {
      if (!address || count[tx.network] >= 14) continue;
      const key = tx.network + ":" + address;
      if (wallets.has(key)) continue;
      wallets.set(key, liveWallet(tx.network, address));
      count[tx.network]++;
    }
  }
  return [...wallets.values()];
}
