"use client";

import Link from "next/link";
import { ArrowUpRight, Crosshair } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { GalaxyMap } from "@/components/visualization/galaxy-map";
import { demoAdapter } from "@/lib/mock-data/demo";
import { networks, type NetworkView } from "@/lib/blockchain/types";

export function ExplorerPreview() {
  const [network, setNetwork] = useState<NetworkView>("all");
  return (
    <div className="explorer-preview">
      <div className="preview-bar">
        <span><Crosshair size={16} /> Orbit Explorer</span>
        <span className="demo-tag"><i /> Demo Mode</span>
      </div>
      <div className="preview-scene">
        <GalaxyMap wallets={demoAdapter.snapshot().wallets} network={network} />
      </div>
      <div className="preview-bar">
        <div className="segmented" role="group" aria-label="Preview network">
          {(["all", "solana", "ethereum"] as const).map((chain) => <button key={chain} type="button" aria-pressed={network === chain} onClick={() => setNetwork(chain)}>{chain === "all" ? "Both" : networks[chain].label}</button>)}
        </div>
        <Button asChild variant="ghost" size="small"><Link href={network === "all" ? "/explorer" : `/explorer?network=${network}`}>Open Explorer <ArrowUpRight size={15} /></Link></Button>
      </div>
    </div>
  );
}
