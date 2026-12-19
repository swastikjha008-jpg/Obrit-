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
    const chain = networks.length === 1 ? networks[0] : "all";

    async function poll() {
      timer = 0;
      if (!document.hidden) {
        const [activity, ...results] = await Promise.allSettled([
          fetchOrbit<FeedResponse>(`transactions?chain=${chain}&limit=50`, controller.signal),
          ...networks.map(async (network) => [network, liveStats(await fetchOrbit<MetricsResponse>(
            `networks/${network}/metrics`, controller.signal,
          ))] as const),
        ] as const);
        if (controller.signal.aborted) return;
        const metrics = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
        failures = activity.status === "fulfilled" ? 0 : Math.min(3, failures + 1);
        setFeed((current) => {
          const stats = { ...current.stats, ...Object.fromEntries(metrics) };
          if (activity.status === "rejected") return { ...current, stats, state: "unavailable" };
          const items = activity.value.items.map(liveTransaction);
          const entries = new Map<string, Transaction>();
          for (const tx of [...items, ...current.transactions]) {
            if (tx.id && !entries.has(tx.id)) entries.set(tx.id, tx);
          }
          const transactions = [...entries.values()]
            .sort((left, right) => (right.timestamp ?? "").localeCompare(left.timestamp ?? ""))
            .slice(0, 100);
          const partial = networks.length < 2 || metrics.length < networks.length || activity.value.unavailable.length > 0;
          return { transactions, stats, state: partial ? "partial" : "live" };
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
