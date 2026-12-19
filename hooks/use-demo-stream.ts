"use client";

import { useEffect, useRef, useState } from "react";
import type { BlockchainAdapter } from "@/lib/blockchain/types";

export function useDemoStream(adapter: BlockchainAdapter, paused: boolean, enabled = true) {
  const [transactions, setTransactions] = useState(() => adapter.snapshot().transactions);
  const pause = useRef(paused);

  useEffect(() => {
    pause.current = paused;
  }, [paused]);

  useEffect(() => enabled ? adapter.subscribe((transaction) => {
    if (!pause.current) setTransactions((current) => [transaction, ...current].slice(0, 100));
  }) : undefined, [adapter, enabled]);

  return transactions;
}
