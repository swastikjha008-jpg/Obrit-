"use client";

import { useEffect, useState } from "react";
import { fetchOrbit, formatAtomic, liveStats, liveTransaction, type BalanceResponse, type FeedResponse, type MetricsResponse } from "@/lib/blockchain/live";
import type { Tx } from "@/lib/backend/core";
import type { Network, NetworkStats, Transaction, Wallet } from "@/lib/blockchain/types";

export type FeedState = "connecting" | "live" | "partial" | "unavailable";

interface LiveFeed {
  transactions: readonly Transaction[];
  stats: Partial<Record<Network, NetworkStats>>;
  state: FeedState;
}

export function useLiveBlockchain(networks: readonly Network[], paused: boolean) {
  const [feed, setFeed] = useState<LiveFeed>({ transactions: [], stats: {}, state: "connecting" });

  useEffect(() => {
    if (!networks.length || paused) return;
    const controller = new AbortController();
    let timer = 0;
    let failures = 0;
    async function poll() {
      timer = 0;
      if (!document.hidden) {
        const samples = await Promise.all(networks.map(async (network) => {
          const [activity, metrics] = await Promise.allSettled([
            fetchOrbit<FeedResponse>(`transactions?chain=${network}&limit=50`, controller.signal),
            fetchOrbit<MetricsResponse>(`networks/${network}/metrics`, controller.signal),
          ]);
          return { network, activity, metrics };
        }));
        if (controller.signal.aborted) return;
        const available = samples.filter(({ activity }) => activity.status === "fulfilled" && !activity.value.unavailable.length).length;
        failures = available ? 0 : Math.min(3, failures + 1);
        setFeed((current) => {
          const stats = { ...current.stats };
          const transactions = samples.flatMap(({ network, activity, metrics }) => {
            if (metrics.status === "fulfilled") stats[network] = liveStats(metrics.value);
            const items = activity.status === "fulfilled" ? activity.value.items.map(liveTransaction) : [];
            const previous = current.transactions.filter((transaction) => transaction.network === network);
            const entries = new Map<string, Transaction>();
            for (const transaction of [...items, ...previous]) {
              if (transaction.id && !entries.has(transaction.id)) entries.set(transaction.id, transaction);
            }
            return [...entries.values()].sort(newestFirst).slice(0, 50);
          }).sort(newestFirst);
          const complete = available === 2 && samples.every(({ metrics }) => metrics.status === "fulfilled");
          return { transactions, stats, state: complete ? "live" : available ? "partial" : "unavailable" };
        });
      }
      timer = window.setTimeout(poll, Math.min(60_000, 12_000 * 2 ** failures));
    }

    function onVisibilityChange() {
      if (document.hidden || !timer) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(poll, 500);
    }

    void poll();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [networks, paused]);

  return feed;
}

function newestFirst(left: Transaction, right: Transaction) {
  return (right.timestamp ?? "").localeCompare(left.timestamp ?? "");
}

export interface WalletDetails {
  balance: string | null;
  transactions: Transaction[] | null;
  state: "ready" | "partial" | "unavailable";
}

export function useLiveWallet(wallet: Wallet | undefined, live: boolean) {
  const [result, setResult] = useState<{ key: string; value: WalletDetails }>();
  const address = wallet?.address;
  const network = wallet?.network;
  const key = `${network}:${address}`;

  useEffect(() => {
    if (!live || !address || !network) return;
    const controller = new AbortController();
    const path = `wallets/${network}/${encodeURIComponent(address)}`;

    void Promise.allSettled([
      fetchOrbit<BalanceResponse>(path, controller.signal),
      fetchOrbit<{ items: Tx[] }>(path + "/transactions?limit=8", controller.signal),
    ]).then(([balance, history]) => {
      if (controller.signal.aborted) return;
      const state = balance.status === "fulfilled" && history.status === "fulfilled" ? "ready"
        : balance.status === "fulfilled" || history.status === "fulfilled" ? "partial" : "unavailable";
      setResult({ key, value: {
        balance: balance.status === "fulfilled"
          ? `${formatAtomic(balance.value.balanceAtomic, balance.value.decimals)} ${balance.value.symbol}`
          : null,
        transactions: history.status === "fulfilled" ? history.value.items.map(liveTransaction) : null,
        state,
      } });
    });

    return () => controller.abort();
  }, [address, key, live, network]);

  return result?.key === key && live ? result.value : undefined;
}
