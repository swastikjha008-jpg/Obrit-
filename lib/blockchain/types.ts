export type Network = "solana" | "ethereum";
export type NetworkView = Network | "all";
export const transactionTypes = ["Transfer", "Swap", "Token transfer", "Contract call", "Program interaction", "Unknown"] as const;
export type TransactionType = (typeof transactionTypes)[number];
export type Point = [number, number, number];

export interface Wallet {
  address: string;
  network: Network;
  name: string;
  kind: "wallet" | "contract" | "address";
  balance: number | null;
  position: Point;
}

export interface Transaction {
  id?: string;
  hash: string;
  network: Network;
  type: TransactionType;
  from: string | null;
  to: string | null;
  amount: number | null;
  displayAmount?: string | null;
  symbol?: string | null;
  status?: "success" | "failed" | "unknown";
  explorerUrl?: string;
  timestamp: string | null;
}

export interface NetworkStats {
  tps: number | null;
  height: number | string | null;
  interval: number | null;
}

export interface BlockchainSnapshot {
  wallets: readonly Wallet[];
  transactions: readonly Transaction[];
  stats: Record<Network, NetworkStats>;
}

export interface BlockchainAdapter {
  mode: "demo" | "live";
  snapshot(): BlockchainSnapshot;
  subscribe(onTransaction: (transaction: Transaction) => void): () => void;
}

export const networks = {
  solana: { label: "Solana", symbol: "SOL", color: "#B797FF", alternate: "#B5F5D8", explorer: "https://explorer.solana.com/address/" },
  ethereum: { label: "Ethereum", symbol: "ETH", color: "#879DFF", alternate: "#AFCBFF", explorer: "https://etherscan.io/address/" },
} as const;

export function matchesNetwork(network: Network, view: NetworkView) {
  return view === "all" || network === view;
}

export function shortAddress(address: string, start = 6, end = 4) {
  return `${address.slice(0, start)}…${address.slice(-end)}`;
}

export function formatTime(timestamp: string | null) {
  return timestamp ? `${timestamp.slice(11, 19)} UTC` : "—";
}
