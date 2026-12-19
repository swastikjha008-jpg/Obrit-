"use client";

import { ArrowUpRight, Check, ChevronDown, Circle, Copy, Diamond, Orbit, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { WalletDetails } from "@/hooks/use-live-blockchain";
import { NetworkMark } from "@/components/brand/network-mark";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { formatTime, matchesNetwork, networks, shortAddress, transactionTypes, type Network, type NetworkStats, type NetworkView, type Transaction, type TransactionType, type Wallet } from "@/lib/blockchain/types";

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });

function metric(value: number | string | null | undefined) {
  if (value == null || (typeof value === "string" && !/^\d+$/.test(value))) return "—";
  return number.format(typeof value === "string" ? BigInt(value) : value);
}

function amountLabel(transaction: Transaction) {
  const amount = transaction.displayAmount === undefined
    ? (transaction.amount === null ? null : number.format(transaction.amount))
    : transaction.displayAmount;
  if (amount === null) return "—";
  const symbol = transaction.symbol === undefined ? networks[transaction.network].symbol : transaction.symbol;
  return symbol ? amount + " " + symbol : amount;
}

function typeLabel(transaction: Transaction) {
  return transaction.type + (transaction.status === "failed" ? " · Failed" : "");
}

function CopyButton({ value, what }: { value: string; what: string }) {
  const [status, setStatus] = useState("Copy " + what);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied");
    } catch {
      setStatus("Clipboard unavailable");
    }
    timer.current = window.setTimeout(() => setStatus("Copy " + what), 2200);
  }

  return (
    <Tooltip label={status}>
      <Button type="button" variant="ghost" size="icon" aria-label={`Copy ${what}`} onClick={copy}>
        {status === "Copied" ? <Check size={14} /> : <Copy size={14} />}
        <span className="sr-only" role="status">{status}</span>
      </Button>
    </Tooltip>
  );
}

export function Panel({ title, open, toggle, side, children }: { title: string; open: boolean; toggle(): void; side: "left" | "right"; children: ReactNode }) {
  return (
    <aside className={`explorer-panel panel-${side} ${open ? "panel-open" : "panel-closed"}`} aria-label={title}>
      <div className="panel-header"><h2>{title}</h2><Tooltip label={`Close ${title.toLowerCase()}`}><Button variant="ghost" size="icon" onClick={toggle} aria-label={`Close ${title.toLowerCase()}`}><X size={17} /></Button></Tooltip></div>
      <div className="panel-body">{children}</div>
    </aside>
  );
}

export function Overview({ live, network, stats, filter, setFilter, wallets, onSelect }: {
  live: boolean;
  network: NetworkView;
  stats: Partial<Record<Network, NetworkStats>>;
  filter: TransactionType | "all";
  setFilter(value: TransactionType | "all"): void;
  wallets: readonly Wallet[];
  onSelect(wallet: Wallet): void;
}) {
  return (
    <>
      {(["solana", "ethereum"] as const).filter((chain) => matchesNetwork(chain, network)).map((chain) => (
        <section className="panel-section" key={chain}>
          <h3 className="panel-chain"><span className={`small-network ${chain}`}><NetworkMark network={chain} /></span>{networks[chain].label}</h3>
          <dl className="stats">
            <div><dt>Transactions / sec</dt><dd>{metric(stats[chain]?.tps)}</dd></div>
            <div><dt>{chain === "solana" ? "Latest slot" : "Latest block"}</dt><dd>{metric(stats[chain]?.height)}</dd></div>
            <div><dt>Avg. {chain === "solana" ? "slot" : "block"} time</dt><dd>{stats[chain]?.interval == null ? "—" : metric(stats[chain].interval) + " s"}</dd></div>
          </dl>
        </section>
      ))}
      <section className="panel-section">
        <label className="panel-label" htmlFor="tx-filter">Transaction filter</label>
        <div className="select-wrap"><select id="tx-filter" value={filter} onChange={(event) => {
          const value = transactionTypes.find((type) => type === event.target.value);
          setFilter(value ?? "all");
        }}><option value="all">All transaction types</option>{transactionTypes.filter((type) => live ? type !== "Swap" : ["Transfer", "Swap", "Contract call"].includes(type)).map((type) => <option key={type}>{type}</option>)}</select><ChevronDown size={14} /></div>
      </section>
      <section className="panel-section">
        <h3 className="panel-label">Map legend</h3>
        <ul className="map-legend">
          <li><Orbit size={15} /> Galaxy <span>Network</span></li>
          <li><Sparkles size={15} /> Star <span>Wallet</span></li>
          <li><ArrowUpRight size={15} /> Comet <span>Transaction</span></li>
          <li><Diamond size={15} /> Planet <span>Contract</span></li>
        </ul>
      </section>
      <section className="panel-section">
        <label className="panel-label" htmlFor="wallet-list">Select a map object</label>
        <div className="select-wrap"><select id="wallet-list" value="" onChange={(event) => {
          const wallet = wallets.find((item) => item.address === event.target.value);
          if (wallet) onSelect(wallet);
        }}><option value="" disabled>Choose an address</option>
          {wallets.filter((wallet) => matchesNetwork(wallet.network, network)).map((wallet) => <option key={wallet.address} value={wallet.address}>{wallet.name}</option>)}
        </select><ChevronDown size={14} /></div>
      </section>
    </>
  );
}

export function Inspector({ wallet, transactions, live, details }: {
  wallet?: Wallet;
  transactions: readonly Transaction[];
  live: boolean;
  details?: WalletDetails;
}) {
  if (!wallet) return <div className="inspector-empty"><Circle size={27} strokeWidth={1.2} /><p>{live ? "Select an observed address or paste one into wallet search." : "Select a wallet or contract to see its sample balance and recent transactions."}</p></div>;
  const { label, symbol, explorer } = networks[wallet.network];
  const observed = transactions.filter((item) => item.network === wallet.network && (item.from === wallet.address || item.to === wallet.address));
  const recent = (details?.transactions ?? observed).slice(0, 8);
  const balance = live ? details?.balance ?? (details ? "Unavailable" : "Loading…")
    : `${metric(wallet.balance)} ${symbol}`;

  return (
    <>
      <section className="panel-section inspector-identity">
        <span className={`small-network ${wallet.network}`}><NetworkMark network={wallet.network} /></span>
        <h3>{wallet.name}</h3>
        <p>{label} · {wallet.kind === "address" ? "Observed address" : wallet.kind === "wallet" ? "Wallet" : wallet.network === "solana" ? "Program" : "Contract"}</p>
        <div className="address-line"><code title={wallet.address}>{shortAddress(wallet.address, 11, 6)}</code><CopyButton value={wallet.address} what="address" /></div>
        <a className="text-link" href={explorer + wallet.address} target="_blank" rel="noreferrer">View on {wallet.network === "solana" ? "Solana Explorer" : "Etherscan"} <ArrowUpRight size={13} /></a>
      </section>
      <section className="panel-section"><h3 className="panel-label">{live ? "Balance" : "Sample balance"}</h3><p className="wallet-balance">{balance}</p></section>
      <section className="panel-section">
        <h3 className="panel-label">Recent transactions</h3>
        {live && details && details.transactions === null && <p className="panel-message">Wallet history is unavailable. Any transactions below came from the recent feed.</p>}
        {recent.length === 0 ? <p className="panel-message">{live && !details ? "Loading wallet history…" : "No recent transactions for this address."}</p> : (
          <ul className="wallet-transactions">
            {recent.map((item) => (
              <li key={item.id ?? item.hash}>
                <div><span>{typeLabel(item)}</span><time dateTime={item.timestamp ?? undefined}>{formatTime(item.timestamp)}</time></div>
                <div><code>{amountLabel(item)}</code><CopyButton value={item.hash} what="transaction hash" /></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export function TransactionStream({ transactions, live }: { transactions: readonly Transaction[]; live: boolean }) {
  if (transactions.length === 0) return <p className="panel-message stream-empty">{live ? "No live transactions match the current filters." : "No demo transactions match the current filters."}</p>;

  return (
    <div className="stream-scroll">
      <table>
        <caption className="sr-only">{live ? "Recent sampled mainnet transactions" : "Recent demo transactions"}</caption>
        <thead><tr><th scope="col">Network</th><th scope="col">Type</th><th scope="col">Transaction</th><th scope="col">Amount</th><th scope="col">Time</th></tr></thead>
        <tbody>{transactions.slice(0, 6).map((item) => (
          <tr key={item.id ?? item.hash}>
            <td><span className={`chain-dot ${item.network}`} />{networks[item.network].label}</td>
            <td>{typeLabel(item)}</td>
            <td><span className="hash-cell"><code title={item.hash}>{item.explorerUrl ? <a href={item.explorerUrl} target="_blank" rel="noreferrer" className="text-link" aria-label="View transaction on block explorer">{shortAddress(item.hash, 9, 5)}</a> : shortAddress(item.hash, 9, 5)}</code><CopyButton value={item.hash} what="transaction hash" /></span></td>
            <td><code>{amountLabel(item)}</code></td>
            <td><time dateTime={item.timestamp ?? undefined}>{formatTime(item.timestamp)}</time></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
