"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { LoadingState } from "@/components/ui/loading-state";
import { GalaxyMap } from "./galaxy-map";
import type { GalaxySceneProps } from "./scene-types";

const Scene = dynamic(() => import("./galaxy-scene"), { ssr: false, loading: () => <LoadingState /> });
const subscribe = () => () => undefined;
let webgl: boolean | undefined;

function checkWebGL() {
  if (webgl !== undefined) return webgl;
  try {
    const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    webgl = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function GalaxyViewport(props: GalaxySceneProps & { onFallbackChange(isFallback: boolean): void }) {
  const hasWebGL = useSyncExternalStore(subscribe, checkWebGL, () => null);
  const fallback = <Fallback {...props} />;
  if (hasWebGL === null) return <LoadingState />;
  if (!hasWebGL) return fallback;
  return <SceneBoundary fallback={fallback}><Scene {...props} /></SceneBoundary>;
}

function Fallback({ wallets, network, selected, onSelect, onFallbackChange }: GalaxySceneProps & { onFallbackChange(isFallback: boolean): void }) {
  useEffect(() => {
    onFallbackChange(true);
  }, [onFallbackChange]);

  return (
    <div className="fallback-map">
      <GalaxyMap wallets={wallets} network={network} selected={selected} select={onSelect} />
      <span className="scene-note">2D map · WebGL unavailable</span>
    </div>
  );
}
