"use client";

import { useId } from "react";
import { networkMarkSources } from "@/components/brand/network-mark";
import { matchesNetwork, networks, type Network, type NetworkView, type Wallet } from "@/lib/blockchain/types";
import { particleRandom, spiralPoint } from "./particle-layout";

function starPaths() {
  const random = particleRandom(24905);
  const paths = ["", "", ""];
  for (let index = 0; index < 650; index++) {
    const x = (random() * 740).toFixed(1);
    const y = (random() * 440).toFixed(1);
    const tier = index % 21 === 0 ? 2 : index % 4 === 0 ? 1 : 0;
    paths[tier] += `M${x},${y}h.03`;
  }
  return paths;
}

function spiralPaths(network: Network) {
  const random = particleRandom(network === "solana" ? 1738 : 1492);
  const paths = ["", "", ""];
  for (let index = 0; index < 840; index++) {
    const { x, z } = spiralPoint(index, random, 142, network === "solana" ? 3 : 2);
    const tier = index % 11 === 0 ? 2 : index % 3 === 0 ? 1 : 0;
    paths[tier] += `M${x.toFixed(1)},${(z * 0.63).toFixed(1)}h.03`;
  }
  return paths;
}

const sky = starPaths();
const skyColors = ["#7892bd", "#b4c5e7", "#dbe7ff"];
const galaxyPaths = { solana: spiralPaths("solana"), ethereum: spiralPaths("ethereum") };

export function GalaxyMap({ wallets, network, selected, select }: {
  wallets: readonly Wallet[];
  network: NetworkView;
  selected?: string;
  select?: (wallet: Wallet) => void;
}) {
  const id = useId();
  const chains = (["solana", "ethereum"] as const).filter((chain) => matchesNetwork(chain, network));
  const center = (chain: Network) => network === "all" ? (chain === "solana" ? 225 : 515) : 370;

  return (
    <svg className="galaxy-map" viewBox="0 0 740 440" aria-label="Two-dimensional galaxy map" role={select ? "group" : "img"}>
      <defs>
        {chains.map((chain) => (
          <radialGradient key={chain} id={`${id}-${chain}`}>
            <stop stopColor={networks[chain].color} stopOpacity=".29" />
            <stop offset=".52" stopColor={networks[chain].color} stopOpacity=".11" />
            <stop offset="1" stopColor={networks[chain].color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <g aria-hidden="true" fill="none" strokeLinecap="round">
        {sky.map((path, index) => <path key={index} d={path} stroke={skyColors[index]} strokeWidth={[0.85, 1.3, 2.1][index]} opacity={[0.26, 0.41, 0.71][index]} />)}
      </g>
      <path d="M0 220h740M370 0v440" stroke="#95a3b7" strokeOpacity=".13" strokeDasharray="3 8" />
      {chains.map((chain) => (
        <g key={chain} aria-hidden="true" transform={`translate(${center(chain)} 220)`}>
          <g transform={`rotate(${chain === "solana" ? -18 : 19})`}>
            <ellipse rx="178" ry="122" fill={`url(#${id}-${chain})`} />
            {[46, 77, 109, 143].map((radius) => <ellipse key={radius} rx={radius} ry={radius * 0.62} fill="none" stroke={networks[chain].color} strokeOpacity=".16" />)}
            <g fill="none" strokeLinecap="round">
              {galaxyPaths[chain].map((path, index) => <path key={index} d={path} stroke={index === 2 ? networks[chain].alternate : networks[chain].color} strokeWidth={[1.05, 1.55, 2.35][index]} opacity={[0.35, 0.59, 0.8][index]} />)}
            </g>
          </g>
          <circle r="14" fill="#0b0d16" stroke={networks[chain].color} strokeOpacity=".47" />
          <image href={networkMarkSources[chain]} x="-8" y="-9" width="16" height="18" />
        </g>
      ))}
      {wallets.filter((wallet) => matchesNetwork(wallet.network, network)).map((wallet) => {
        const x = center(wallet.network) + wallet.position[0] * 36;
        const y = 220 + wallet.position[2] * 24 - wallet.position[1] * 23;
        return (
          <g key={wallet.address} transform={`translate(${x} ${y})`} className={select ? "map-node" : undefined}
            role={select ? "button" : undefined} tabIndex={select ? 0 : undefined} aria-label={wallet.name}
            onClick={select ? () => select(wallet) : undefined}
            onKeyDown={select ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(wallet); } } : undefined}>
            <circle r="11" fill={networks[wallet.network].color} opacity={selected === wallet.address ? ".5" : ".13"} />
            {wallet.kind === "contract" ? <rect x="-3" y="-3" width="6" height="6" transform="rotate(45)" fill={networks[wallet.network].alternate} /> : <circle r="3" fill={networks[wallet.network].alternate} />}
          </g>
        );
      })}
    </svg>
  );
}
