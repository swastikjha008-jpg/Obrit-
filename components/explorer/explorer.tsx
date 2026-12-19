"use client";

import { Crosshair, Expand, Gauge, Maximize, Minimize, Minus, PanelLeft, PanelRight, Pause, Play, Plus, Search, SlidersHorizontal, Waves } from "lucide-react";
import { Popover } from "radix-ui";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactElement } from "react";
import { Logo } from "@/components/brand/logo";
import { NetworkMark } from "@/components/brand/network-mark";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipProvider } from "@/components/ui/tooltip";
import { GalaxyViewport } from "@/components/visualization/galaxy-viewport";
import type { CameraAction } from "@/components/visualization/scene-types";
import { useLiveBlockchain, useLiveWallet } from "@/hooks/use-live-blockchain";
import { walletsFromFeed } from "@/lib/blockchain/live";
import { useDemoStream } from "@/hooks/use-demo-stream";
import { useMedia } from "@/hooks/use-media";
import { matchesNetwork, networks, type Network, type NetworkView, type TransactionType, type Wallet } from "@/lib/blockchain/types";
import { demoAdapter } from "@/lib/mock-data/demo";
import { Inspector, Overview, Panel, TransactionStream } from "./panels";
import { WalletSearch } from "./wallet-search";

const snapshot = demoAdapter.snapshot();

function subscribeVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

function IconButton({ label, onClick, children, pressed, disabled }: {
  label: string; onClick(): void; children: ReactElement; pressed?: boolean; disabled?: boolean;
}) {
  return <Tooltip label={label}><Button variant="ghost" size="icon" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>{children}</Button></Tooltip>;
}

export function Explorer({ initialNetwork, liveNetworks }: { initialNetwork: NetworkView; liveNetworks: readonly Network[] }) {
  const live = liveNetworks.length > 0;
  const [network, setNetwork] = useState(initialNetwork);
  const [selected, setSelected] = useState(() => live ? undefined : snapshot.wallets.find((wallet) => matchesNetwork(wallet.network, initialNetwork)));
  const [filter, setFilter] = useState<TransactionType | "all">("all");
  const [search, setSearch] = useState(false);
  const [left, setLeft] = useState<boolean | undefined>();
  const [right, setRight] = useState<boolean | undefined>();
  const [paused, setPaused] = useState<boolean | undefined>();
  const [streamPaused, setStreamPaused] = useState(false);
  const [streamOpen, setStreamOpen] = useState(false);
  const [lowQuality, setLowQuality] = useState<boolean | undefined>();
  const [zoom, setZoom] = useState(100);
  const [fallback, setFallback] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [action, setAction] = useState<CameraAction>({ id: 0, action: "reset" });
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const desktop = useMedia("(min-width: 1050px)");
  const mobile = useMedia("(max-width: 760px)");
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)");
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  const leftOpen = left ?? desktop;
  const rightOpen = right ?? desktop;
  const motionPaused = paused ?? reducedMotion;
  const graphicsLow = lowQuality ?? mobile;
  const demoTransactions = useDemoStream(demoAdapter, streamPaused, !live);
  const feed = useLiveBlockchain(liveNetworks, streamPaused);
  const transactions = live ? feed.transactions : demoTransactions;
  const stats = live ? feed.stats : snapshot.stats;
  const walletDetails = useLiveWallet(selected, live);
  const wallets = useMemo(() => {
    if (!live) return snapshot.wallets;
    const observed = walletsFromFeed(transactions);
    if (selected && !observed.some((wallet) => wallet.network === selected.network && wallet.address === selected.address)) {
      observed.push(selected);
    }
    return observed;
  }, [live, selected, transactions]);
  const hasProvider = network === "all" || liveNetworks.includes(network);
  const feedLabel = !live ? "Demo Mode" : !hasProvider ? "RPC unavailable" : streamPaused ? "Live feed paused"
    : { connecting: "Connecting", live: "Live sample", partial: "Partial live sample", unavailable: "Feed unavailable" }[feed.state];
  const visible = useMemo(() => transactions.filter((item) =>
    matchesNetwork(item.network, network) && (filter === "all" || item.type === filter)), [filter, network, transactions]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearch((open) => !open);
      }
      if (event.key === "Escape" && !document.fullscreenElement) setFullscreen(false);
    }
    function handleFullscreen() {
      setNativeFullscreen(Boolean(document.fullscreenElement));
    }
    window.addEventListener("keydown", handleKey);
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.removeEventListener("fullscreenchange", handleFullscreen);
    };
  }, []);

  function searchChange(open: boolean) {
    setSearch(open);
    if (!open) requestAnimationFrame(() => searchTrigger.current?.focus());
  }

  function selectWallet(wallet: Wallet) {
    if (!matchesNetwork(wallet.network, network)) setNetwork(wallet.network);
    setSelected(wallet);
    setRight(true);
    if (mobile) setLeft(false);
  }

  function changeNetwork(view: NetworkView) {
    setNetwork(view);
    if (!selected || !matchesNetwork(selected.network, view)) {
      setSelected(wallets.find((wallet) => matchesNetwork(wallet.network, view)));
    }
    cameraAction("reset");
  }

  function cameraAction(next: CameraAction["action"]) {
    setAction((current) => ({ id: current.id + 1, action: next }));
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (fullscreen) {
      setFullscreen(false);
    } else {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        setFullscreen(true);
      }
    }
  }

  function togglePanel(side: "left" | "right") {
    if (side === "left") {
      setLeft(!leftOpen);
      if (!leftOpen && mobile) setRight(false);
    } else {
      setRight(!rightOpen);
      if (!rightOpen && mobile) setLeft(false);
    }
  }

  return (
    <TooltipProvider delayDuration={350}>
      <main className={`explorer-shell ${fullscreen ? "explorer-fullscreen" : ""}`} aria-label="Orbit explorer">
        <header className="explorer-top">
          <Logo />
          <div className="segmented network-control" role="group" aria-label="Network view">
            {(["all", "solana", "ethereum"] as const).map((chain) => (
              <button type="button" key={chain} aria-pressed={network === chain} onClick={() => changeNetwork(chain)}>
                {chain !== "all" && <span className={`selector-mark ${chain}`}><NetworkMark network={chain} /></span>}
                {chain === "all" ? "Both" : networks[chain].label}
              </button>
            ))}
          </div>
          <button className="search-trigger" aria-label="Search wallet address" aria-haspopup="dialog" onClick={() => setSearch(true)} ref={searchTrigger}><Search size={16} /><span className="search-wide">Search wallet address</span><span className="search-narrow">Search wallets</span><kbd>Ctrl K</kbd></button>
          <div className="explorer-top-end">
            <span className="demo-tag" role="status" title={live ? "Sampled mainnet activity from configured RPC providers" : "Simulated blockchain activity"}><i /> {feedLabel}</span>
            <Popover.Root>
              <Tooltip label="Settings">
                <Popover.Trigger asChild><Button variant="ghost" size="icon" aria-label="Settings"><SlidersHorizontal size={17} /></Button></Popover.Trigger>
              </Tooltip>
              <Popover.Portal>
                <Popover.Content align="end" sideOffset={8} className="settings-popover">
                  <h2>Settings</h2>
                  <label><Gauge size={16} /> Low graphics quality <input type="checkbox" checked={graphicsLow} onChange={(event) => setLowQuality(event.target.checked)} disabled={fallback} /></label>
                  <label><Pause size={16} /> Pause galaxy motion <input type="checkbox" checked={motionPaused} onChange={(event) => setPaused(event.target.checked)} disabled={fallback} /></label>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </header>
        <WalletSearch open={search} onOpenChange={searchChange} wallets={wallets} liveNetworks={liveNetworks} onSelect={selectWallet} />
        <div className={`explorer-workspace ${leftOpen ? "workspace-left" : ""} ${rightOpen ? "workspace-right" : ""}`}>
          <Panel title="Network overview" open={leftOpen} toggle={() => togglePanel("left")} side="left">
            <Overview live={live} network={network} stats={stats} filter={filter} setFilter={setFilter} wallets={wallets} onSelect={selectWallet} />
          </Panel>
          <section className="scene-shell" aria-label="Galaxy visualization">
            <GalaxyViewport wallets={wallets} transactions={visible} network={network} selected={selected?.address ?? ""}
              onSelect={selectWallet} onZoom={setZoom} paused={motionPaused || hidden} lowQuality={graphicsLow} action={action} onFallbackChange={setFallback} />
            <div className="scene-top">
              <div><p className="micro"><span className="signal" /> {fallback ? "Galaxy map" : "Galaxy view"}</p><h1>{network === "all" ? "On-chain universe" : networks[network].label + " galaxy"}</h1></div>
              <div className="scene-panel-controls">
                <IconButton label={leftOpen ? "Hide network overview" : "Show network overview"} pressed={leftOpen} onClick={() => togglePanel("left")}><PanelLeft size={17} /></IconButton>
                <IconButton label={rightOpen ? "Hide wallet inspector" : "Show wallet inspector"} pressed={rightOpen} onClick={() => togglePanel("right")}><PanelRight size={17} /></IconButton>
              </div>
            </div>
            <div className="scene-controls">
              {!fallback && <>
                <IconButton label="Zoom in" onClick={() => cameraAction("in")}><Plus size={17} /></IconButton>
                <IconButton label="Zoom out" onClick={() => cameraAction("out")}><Minus size={17} /></IconButton>
                <IconButton label="Reset camera" onClick={() => cameraAction("reset")}><Crosshair size={17} /></IconButton>
                <IconButton label={motionPaused ? "Resume galaxy motion" : "Pause galaxy motion"} pressed={motionPaused} onClick={() => setPaused(!motionPaused)}>{motionPaused ? <Play size={16} /> : <Pause size={16} />}</IconButton>
              </>}
              <IconButton label={nativeFullscreen || fullscreen ? "Exit fullscreen" : "Enter fullscreen"} onClick={toggleFullscreen}>{nativeFullscreen || fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}</IconButton>
            </div>
            {!fallback && <p className="scene-note">Drag to rotate · Scroll or pinch to zoom</p>}
          </section>
          <Panel title="Wallet inspector" open={rightOpen} toggle={() => togglePanel("right")} side="right">
            <Inspector wallet={selected} transactions={transactions} live={live} details={walletDetails} />
          </Panel>
        </div>
        <footer className="stream">
          <div className="stream-bar">
            <button className="stream-toggle" aria-expanded={streamOpen} aria-controls="transaction-stream" onClick={() => setStreamOpen(!streamOpen)}><Waves size={17} /> <span>Transaction stream</span><Expand size={12} /></button>
            <span className="stream-latest">{visible[0] ? `${networks[visible[0].network].label} · ${visible[0].type}` : live && !hasProvider ? "Provider is not configured" : "No matching transactions"}</span>
            <div className="stream-actions">
              <IconButton label={streamPaused ? "Resume transaction stream" : "Pause transaction stream"} pressed={streamPaused} onClick={() => setStreamPaused(!streamPaused)}>{streamPaused ? <Play size={16} /> : <Pause size={16} />}</IconButton>
              <span className="micro zoom-label">{fallback ? "2D map" : `${zoom}% zoom`}</span>
            </div>
          </div>
          <div id="transaction-stream" hidden={!streamOpen}><TransactionStream transactions={visible} live={live} /></div>
        </footer>
      </main>
    </TooltipProvider>
  );
}
