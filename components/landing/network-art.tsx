import { NetworkMark } from "@/components/brand/network-mark";

export function NetworkArt({ network }: { network: "solana" | "ethereum" }) {
  return (
    <div className={`network-art ${network}`} aria-hidden="true">
      <span className="network-halo" />
      <svg viewBox="0 0 420 240" fill="none" preserveAspectRatio="xMidYMid slice">
        <path d="M0 120h420M210 0v240" stroke="currentColor" opacity=".22" strokeDasharray="2 6" />
        <circle cx="210" cy="120" r="66" stroke="currentColor" opacity=".24" />
        <circle cx="210" cy="120" r="88" stroke="currentColor" opacity=".16" />
        <circle cx="210" cy="120" r="110" stroke="currentColor" opacity=".12" />
        <ellipse cx="210" cy="120" rx="165" ry="45" transform={network === "solana" ? "rotate(-21 210 120)" : "rotate(24 210 120)"} stroke="currentColor" opacity=".55" />
        <circle cx={network === "solana" ? 323 : 100} cy={network === "solana" ? 77 : 73} r="3" fill="currentColor" />
        <circle cx="80" cy="140" r="1.5" fill="currentColor" />
        <circle cx="358" cy="128" r="1.5" fill="currentColor" />
        <circle cx="280" cy="32" r="1" fill="currentColor" />
        <circle cx="135" cy="200" r="1" fill="currentColor" />
      </svg>
      <div className="network-emblem"><NetworkMark network={network} /></div>
    </div>
  );
}
