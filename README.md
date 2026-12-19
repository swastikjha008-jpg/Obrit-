<div align="center">

  <img src="./public/brand/orbit-icon.svg" alt="Orbit" width="92" />

  # O R B I T

  ### The universe is on-chain.

  A three-dimensional blockchain observatory for Solana and Ethereum.

  Explore networks as galaxies, discover wallets as stars, and watch transactions leave trails across the on-chain universe.

  ![Solana](https://img.shields.io/badge/Solana-9945FF?style=for-the-badge&logo=solana&logoColor=white)
  ![Ethereum](https://img.shields.io/badge/Ethereum-627EEA?style=for-the-badge&logo=ethereum&logoColor=white)
  ![3D Explorer](https://img.shields.io/badge/3D_Explorer-B5F5D8?style=for-the-badge&logo=three.js&logoColor=0B0B10)

  [Features](#-mission-control) · [Networks](#-supported-networks) · [Tech Stack](#-built-with) · [Getting Started](#-launch-orbit)

</div>

<br />

![Orbit Explorer](./docs/images/orbit-explorer.png)

<p align="center"><sub>Two networks. One universe. Infinite discoveries.</sub></p>

---

## 🌌 The On-Chain Universe

Traditional blockchain explorers present on-chain activity through tables, numbers, and transaction hashes.

**Orbit takes a different perspective.**

It transforms sampled blockchain activity into an immersive, interactive cosmic landscape where users can explore wallets, transactions, smart contracts, and entire blockchain networks.

| Celestial Object | On-Chain Meaning |
| :--- | :--- |
| 🌀 **Galaxy** | Blockchain network |
| ✦ **Star** | Observed wallet address |
| ☄️ **Comet** | Transaction between addresses |
| 🪐 **Planet** | Smart contract or on-chain program |

## 🛸 Mission Control

| Feature | Description |
| :--- | :--- |
| **Interactive 3D Explorer** | Navigate, rotate, and zoom into particle-based galaxies. |
| **Multi-Chain Exploration** | Explore Solana, Ethereum, or both networks simultaneously. |
| **Transaction Stream** | Observe and filter sampled on-chain transactions. |
| **Wallet Inspector** | Inspect native-token balances and recent wallet activity. |
| **Network Telemetry** | Monitor throughput, block heights, slots, and network metrics. |
| **Wallet Search** | Search public blockchain addresses. |
| **Demo Mode** | Explore simulated blockchain activity without API keys. |
| **Visualization Controls** | Adjust graphics quality, pause animations, and enter fullscreen mode. |

## 🪐 Supported Networks

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./public/brand/solana.svg" alt="Solana" width="48" height="48" />
      <h3>Solana</h3>
      <p><code>SOL</code> · Mainnet</p>
      <p>Explore wallets, recent slots, transfers, and on-chain programs.</p>
      <a href="https://explorer.solana.com/">Solana Explorer ↗</a>
    </td>
    <td align="center" width="50%">
      <img src="./public/brand/ethereum.svg" alt="Ethereum" width="48" height="48" />
      <h3>Ethereum</h3>
      <p><code>ETH</code> · Mainnet</p>
      <p>Discover blocks, wallet activity, transfers, and smart contracts.</p>
      <a href="https://etherscan.io/">Etherscan ↗</a>
    </td>
  </tr>
</table>

## ⚡ Use Cases

- **Web3 Exploration** — Discover public blockchain activity without connecting a wallet.
- **Blockchain Education** — Understand blockchain concepts through interactive visualization.
- **Network Observation** — Compare activity across Solana and Ethereum.
- **Developer Research** — Explore public addresses and transactions.
- **Data Visualization** — Experience blockchain data beyond conventional tables and charts.

> Orbit is a blockchain visualization and exploration tool, not a wallet or trading platform. Live mode displays sampled mainnet activity, while Demo Mode uses simulated data.

---

## 🧰 Built With

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-0B0B10?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-0B0B10?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-0B0B10?style=for-the-badge&logo=typescript&logoColor=3178C6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0B0B10?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)

![Three.js](https://img.shields.io/badge/Three.js-0B0B10?style=for-the-badge&logo=three.js&logoColor=B5F5D8)
![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber-0B0B10?style=for-the-badge&logo=react&logoColor=B5F5D8)
![Motion](https://img.shields.io/badge/Motion-0B0B10?style=for-the-badge)
![Viem](https://img.shields.io/badge/Viem-0B0B10?style=for-the-badge)

![Solana](https://img.shields.io/badge/Solana-0B0B10?style=for-the-badge&logo=solana&logoColor=14F195)
![Ethereum](https://img.shields.io/badge/Ethereum-0B0B10?style=for-the-badge&logo=ethereum&logoColor=627EEA)
![Helius](https://img.shields.io/badge/Helius-9945FF?style=for-the-badge)
![Alchemy](https://img.shields.io/badge/Alchemy-627EEA?style=for-the-badge)

![pnpm](https://img.shields.io/badge/pnpm-0B0B10?style=for-the-badge&logo=pnpm&logoColor=F69220)
![Zod](https://img.shields.io/badge/Zod-0B0B10?style=for-the-badge&logo=zod&logoColor=3068B7)
![Vitest](https://img.shields.io/badge/Vitest-0B0B10?style=for-the-badge&logo=vitest&logoColor=6E9F18)

</div>

| Layer | Technologies |
| :--- | :--- |
| **Application** | Next.js 16, React 19, TypeScript |
| **3D Visualization** | Three.js, React Three Fiber, Drei |
| **Interface** | Tailwind CSS, Radix UI, Motion, Lucide |
| **Blockchain** | Solana, Ethereum, Viem |
| **RPC Providers** | Helius, Alchemy |
| **API & Validation** | Next.js Route Handlers, Zod |
| **Developer Tooling** | pnpm, ESLint, Vitest |

---

## 🚀 Launch Orbit

### Prerequisites

- Node.js 24
- pnpm 11

### Installation

From the repository root:

```bash
pnpm install --frozen-lockfile
```

### Environment Variables

Create a `.env.local` file using `.env.example` and configure your RPC providers:

```env
SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=YOUR_HELIUS_KEY
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_ALCHEMY_KEY
```

| Environment Variable | Description |
| :--- | :--- |
| `SOLANA_RPC_URL` | Solana mainnet RPC endpoint |
| `ETHEREUM_RPC_URL` | Ethereum mainnet RPC endpoint |

> Both RPC endpoints are optional. Orbit automatically launches in Demo Mode when no providers are configured.

### Start Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📡 API Reference

| Endpoint | Description |
| :--- | :--- |
| `GET /api/health` | Provider availability |
| `GET /api/networks` | Supported network availability |
| `GET /api/networks/{chain}/metrics` | Network throughput and metrics |
| `GET /api/transactions` | Sampled blockchain transactions |
| `GET /api/transactions/{chain}/{id}` | Transaction details |
| `GET /api/wallets/{chain}/{address}` | Native-token wallet balance |
| `GET /api/wallets/{chain}/{address}/transactions` | Recent wallet transactions |

Use `solana` or `ethereum` as the `{chain}` parameter.

## 🛰️ Development Commands

```bash
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

---

<div align="center">

  <img src="./public/brand/orbit-icon.svg" alt="Orbit" width="48" />

  ### Your next discovery is one orbit away.

  Built by **[Swastik Jha](https://github.com/swastikjha008-jpg)**

  ⭐ If you find Orbit interesting, consider starring the repository.

</div>
