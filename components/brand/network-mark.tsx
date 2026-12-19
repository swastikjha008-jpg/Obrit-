import Image from "next/image";
import type { Network } from "@/lib/blockchain/types";

export const networkMarkSources = {
  solana: "/brand/solana.svg",
  ethereum: "/brand/ethereum.svg",
} as const;

export function NetworkMark({ network }: { network: Network }) {
  return <Image className="network-mark" src={networkMarkSources[network]} alt="" width={32} height={32} unoptimized />;
}
