import type { Metadata } from "next";
import { configuredNetworks } from "@/lib/backend/core";
import { Explorer } from "@/components/explorer/explorer";

export const metadata: Metadata = { title: "Explorer" };

export default async function ExplorerPage({ searchParams }: { searchParams: Promise<{ network?: string }> }) {
  const { network } = await searchParams;
  return <Explorer liveNetworks={configuredNetworks()} initialNetwork={network === "solana" || network === "ethereum" ? network : "all"} />;
}
