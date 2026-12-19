"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Billboard, Line, OrbitControls } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { AdditiveBlending, PerspectiveCamera, QuadraticBezierCurve3, SRGBColorSpace, TextureLoader, Vector3, type Group } from "three";
import { networkMarkSources } from "@/components/brand/network-mark";
import { ParticleGalaxy } from "@/components/ui/particle-galaxy";
import { matchesNetwork, networks, type Network, type NetworkView, type Wallet } from "@/lib/blockchain/types";
import type { GalaxySceneProps } from "./scene-types";

const cameraPosition: [number, number, number] = [0, 9.5, 13];
const baseDistance = Math.hypot(cameraPosition[1], cameraPosition[2]);
const origin = new Vector3();

function chainOffset(chain: Network, network: NetworkView) {
  return network === "all" ? (chain === "solana" ? -4.35 : 4.35) : 0;
}

const galaxyPalettes = {
  solana: ["#c585ff", "#9945ff", "#32ffbc"],
  ethereum: ["#d2deff", "#7794ff", "#5763ff"],
} as const;

const skyPalette = ["#869fd0", "#b5c9ed", "#d6bdec"] as const;

function Galaxy({ chain, offset, lowQuality, paused }: { chain: Network; offset: number; lowQuality: boolean; paused: boolean }) {
  const { color } = networks[chain];
  const mark = useLoader(TextureLoader, networkMarkSources[chain]);

  const rings = useMemo(() => [1.15, 2.08, 3.05, 4.0].map((radius) =>
    Array.from({ length: 97 }, (_, index) => {
      const theta = index * Math.PI / 48;
      return new Vector3(radius * Math.cos(theta), -0.19, radius * Math.sin(theta));
    })), []);

  return (
    <group position={[offset, 0, 0]}>
      <ParticleGalaxy colors={galaxyPalettes[chain]} seed={chain === "solana" ? 1738 : 1492}
        particleCount={lowQuality ? 1600 : 4800} particleSize={2.2} spread={4.32}
        spiralArms={chain === "solana" ? 3 : 2} density={0.64} glow={70} pulsate paused={paused} />
      {rings.map((points, index) => <Line key={index} points={points} color={color} opacity={0.11} transparent lineWidth={0.6} />)}
      <Billboard position={[0, 0.2, 0]}>
        <mesh renderOrder={3}>
          <circleGeometry args={[0.31, 32]} />
          <meshBasicMaterial color="#0b0d16" transparent depthTest={false} depthWrite={false} />
        </mesh>
        <mesh renderOrder={4}>
          <ringGeometry args={[0.294, 0.31, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.68} depthTest={false} depthWrite={false} />
        </mesh>
        <mesh renderOrder={5}>
          <planeGeometry args={chain === "solana" ? [0.33, 0.29] : [0.47, 0.47]} />
          <meshBasicMaterial map={mark} map-colorSpace={SRGBColorSpace} transparent
            alphaTest={0.02} depthTest={false} depthWrite={false} toneMapped={false} />
        </mesh>
      </Billboard>
    </group>
  );
}

function WalletNode({ wallet, offset, selected, onSelect }: { wallet: Wallet; offset: number; selected: boolean; onSelect(wallet: Wallet): void }) {
  const [hovered, setHovered] = useState(false);
  const { color, alternate } = networks[wallet.network];
  return (
    <group position={[wallet.position[0] + offset, wallet.position[1], wallet.position[2]]}>
      <mesh onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
        onClick={(event) => { event.stopPropagation(); onSelect(wallet); }}>
        <sphereGeometry args={[0.26, 8, 8]} /><meshBasicMaterial visible={false} />
      </mesh>
      <mesh scale={selected || hovered ? 1.3 : 1}>
        {wallet.kind === "contract" ? <octahedronGeometry args={[0.16]} /> : <sphereGeometry args={[0.092, 10, 8]} />}
        <meshBasicMaterial color={alternate} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[selected || hovered ? 0.28 : 0.16, 12, 8]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={selected || hovered ? 0.38 : 0.15} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Comet({ from, to, offset, paused, index }: { from: Wallet; to: Wallet; offset: number; paused: boolean; index: number }) {
  const head = useRef<Group>(null);
  const progress = useRef(0);
  const color = networks[from.network].alternate;
  const { curve, trail } = useMemo(() => {
    const a = new Vector3(...from.position);
    const b = new Vector3(...to.position);
    const arc = a.clone().lerp(b, 0.5).add(new Vector3(0, 1.25, 0));
    const curve = new QuadraticBezierCurve3(a, arc, b);
    return { curve, trail: curve.getPoints(34) };
  }, [from.position, to.position]);

  useFrame((_, delta) => {
    if (paused || !head.current) return;
    progress.current = (progress.current + Math.min(delta, 0.055) * 0.38) % 1;
    curve.getPointAt((progress.current + index * 0.19) % 1, head.current.position);
  });

  return (
    <group position={[offset, 0, 0]}>
      <Line points={trail} color={color} lineWidth={1.15} transparent opacity={0.43} />
      <group ref={head} position={curve.getPointAt(0.22 + index * 0.12)}>
        <mesh><sphereGeometry args={[0.066, 10, 8]} /><meshBasicMaterial color="#f5fffb" toneMapped={false} /></mesh>
        <mesh position={[-0.07, 0, 0]}><sphereGeometry args={[0.13, 10, 8]} /><meshBasicMaterial color={color} transparent opacity={0.42} blending={AdditiveBlending} depthWrite={false} /></mesh>
      </group>
    </group>
  );
}

function Camera({ action, onZoom, network }: Pick<GalaxySceneProps, "action" | "onZoom" | "network">) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const lastAction = useRef(action.id);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));

  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const fit = Math.max(0.3, Math.min(1, aspect / (network === "all" ? 1.12 : 0.68)));
    const focalLength = camera.getFilmHeight() / (2 * Math.tan(53 * Math.PI / 360));
    camera.setFocalLength(focalLength * fit);
    invalidate();
  }, [aspect, camera, invalidate, network]);

  useEffect(() => {
    const control = controls.current;
    if (!control || lastAction.current === action.id) return;
    lastAction.current = action.id;
    if (action.action === "reset") {
      camera.position.set(...cameraPosition);
      control.target.copy(origin);
    } else {
      const direction = camera.position.clone().sub(control.target);
      const distance = Math.max(3, Math.min(38, direction.length() * (action.action === "in" ? 0.8 : 1.25)));
      camera.position.copy(control.target).add(direction.setLength(distance));
    }
    control.update();
    onZoom(Math.round(baseDistance / camera.position.distanceTo(control.target) * 100));
    invalidate();
  }, [action, camera, invalidate, onZoom]);

  return <OrbitControls ref={controls} makeDefault minDistance={3} maxDistance={38} maxPolarAngle={Math.PI * 0.84} enableDamping={false}
    onChange={() => { if (controls.current) onZoom(Math.round(baseDistance / camera.position.distanceTo(controls.current.target) * 100)); }} />;
}

export default function GalaxyScene({ wallets, transactions, network, selected, onSelect, onZoom, paused, lowQuality, action }: GalaxySceneProps) {
  const visibleWallets = wallets.filter((wallet) => matchesNetwork(wallet.network, network));
  const visibleChains = (["solana", "ethereum"] as const).filter((chain) => matchesNetwork(chain, network));
  const byAddress = useMemo(() => new Map(wallets.map((wallet) => [`${wallet.network}:${wallet.address}`, wallet])), [wallets]);
  const cometLimit = network === "all" ? (lowQuality ? 1 : 2) : (lowQuality ? 3 : 5);
  const comets = visibleChains.flatMap((chain) => transactions.flatMap((transaction) => {
    if (transaction.network !== chain || !transaction.from || !transaction.to) return [];
    const from = byAddress.get(`${chain}:${transaction.from}`);
    const to = byAddress.get(`${chain}:${transaction.to}`);
    return from && to ? [{ transaction, from, to }] : [];
  }).slice(0, cometLimit));
  return (
    <Canvas camera={{ position: cameraPosition, fov: 53, near: 0.1, far: 90 }} dpr={lowQuality ? 1 : [1, 1.5]}
      frameloop={paused ? "demand" : "always"} gl={{ antialias: !lowQuality, powerPreference: "low-power" }}
      aria-label="Interactive 3D blockchain galaxy">
      <color attach="background" args={["#06080f"]} />
      <ParticleGalaxy mode="starfield" colors={skyPalette} seed={24905} particleCount={lowQuality ? 1450 : 4800}
        spread={32} density={0.72} glow={52} particleSize={1.9} />
      {visibleChains.map((chain) => (
        <Galaxy key={chain} chain={chain} lowQuality={lowQuality} paused={paused} offset={chainOffset(chain, network)} />
      ))}
      {visibleWallets.map((wallet) => <WalletNode key={wallet.address} wallet={wallet} offset={chainOffset(wallet.network, network)} selected={selected === wallet.address} onSelect={onSelect} />)}
      {comets.map(({ transaction, from, to }, index) => (
        <Comet key={transaction.id ?? transaction.hash} from={from} to={to} offset={chainOffset(transaction.network, network)} paused={paused} index={index} />
      ))}
      <Camera action={action} onZoom={onZoom} network={network} />
    </Canvas>
  );
}
