import type { NetworkView, Transaction, Wallet } from "@/lib/blockchain/types";

export interface CameraAction {
  id: number;
  action: "in" | "out" | "reset";
}

export interface GalaxySceneProps {
  wallets: readonly Wallet[];
  transactions: readonly Transaction[];
  network: NetworkView;
  selected: string;
  onSelect(wallet: Wallet): void;
  onZoom(zoom: number): void;
  paused: boolean;
  lowQuality: boolean;
  action: CameraAction;
}
