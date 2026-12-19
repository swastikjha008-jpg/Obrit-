import { type BlockchainAdapter, type BlockchainSnapshot, type Network, type Transaction, type Wallet } from "@/lib/blockchain/types";

const transactionTypes = ["Transfer", "Swap", "Contract call"] as const;
const epoch = Date.UTC(2026, 0, 1, 12);
const interval = 2800;
const base58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const hex = "0123456789abcdef";

function random(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function token(seed: number, length: number, alphabet: string) {
  const next = random(seed);
  return Array.from({ length }, () => alphabet[Math.floor(next() * alphabet.length)]).join("");
}

const labels = ["Meridian", "Aster", "Kepler", "Vega", "Altair", "Polaris", "Lyra", "Cygnus", "Deneb", "Arcturus", "Sirius", "Pulsar"];
const knownDemoWallets = {
  solana: "9xQeWvG816bUx9EPZzGg2UUTR1W2L8fRA1Uy6BEhYxj",
  ethereum: "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
};
const chains = ["solana", "ethereum"] as const;

const byChain = Object.fromEntries(chains.map((network, chainIndex) => {
  const rng = random(202608 + chainIndex * 563);
  const wallets = labels.map<Wallet>((label, index) => {
    const seed = 19_129 + chainIndex * 30_991 + index * 501;
    const isSolana = network === "solana";
    const angle = index * 2.39996 + chainIndex * 0.7;
    const radius = 0.95 + Math.sqrt(index + 1) * 0.79;
    return {
      address: index === 0 ? knownDemoWallets[network] : isSolana ? `${2 + index % 7}${token(seed, 43, base58)}` : `0x${token(seed, 40, hex)}`,
      network,
      name: `${label} ${isSolana ? "SOL" : "ETH"}`,
      kind: index === 5 || index === 9 ? "contract" : "wallet",
      balance: Number((rng() * (isSolana ? 420 : 37) + 0.05).toFixed(4)),
      position: [Math.cos(angle) * radius, (rng() - 0.5) * 0.8, Math.sin(angle) * radius],
    };
  });
  return [network, wallets];
})) as Record<Network, Wallet[]>;

function transactionAt(index: number): Transaction {
  const network = chains[index % 2];
  const wallets = byChain[network];
  const from = Math.floor(index / 2) % wallets.length;
  const type = transactionTypes[index % transactionTypes.length];
  const to = type === "Contract call" && from !== 5 ? 5 : (from + 1 + index % 5) % wallets.length;
  const seed = 7919 + index * 3571;
  return {
    hash: network === "solana" ? `3${token(seed, 86, base58)}` : `0x${token(seed, 64, hex)}`,
    network,
    type,
    from: wallets[from].address,
    to: wallets[to].address,
    amount: Number((random(seed)() * (network === "solana" ? 68 : 3.7) + 0.001).toFixed(4)),
    timestamp: new Date(epoch + index * interval).toISOString(),
  };
}

const initialSize = 48;
const snapshot: BlockchainSnapshot = {
  wallets: [...byChain.solana, ...byChain.ethereum],
  transactions: Array.from({ length: initialSize }, (_, index) => transactionAt(initialSize - index - 1)),
  stats: {
    solana: { tps: 2431, height: 316842095, interval: 0.42 },
    ethereum: { tps: 14.8, height: 21582749, interval: 12.1 },
  },
};

export const demoAdapter: BlockchainAdapter = {
  mode: "demo",
  snapshot: () => snapshot,
  subscribe(onTransaction) {
    let index = initialSize;
    const timer = window.setInterval(() => {
      if (!document.hidden) onTransaction(transactionAt(index++));
    }, interval);
    return () => window.clearInterval(timer);
  },
};
