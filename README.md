# Orbit

Orbit is a 3D observatory for Solana and Ethereum. Explore sampled mainnet activity, follow transactions between addresses, and inspect wallet balances and history.

![Orbit Explorer showing the Solana and Ethereum galaxies in Demo Mode](docs/images/orbit-explorer.png)

## Local development

Use Node.js 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [Orbit](http://localhost:3000) or go directly to the [explorer](http://localhost:3000/explorer). The frontend and API run in the same Next.js app.

## Connect live data

Copy `.env.example` to `.env.local`, fill in either or both HTTPS provider URLs, and restart the app.

| Variable | Provider |
| --- | --- |
| `SOLANA_RPC_URL` | Solana mainnet RPC, such as Helius |
| `ETHEREUM_RPC_URL` | Ethereum mainnet RPC. Use Alchemy for wallet transaction history |

Keep both variables server-side. With one provider, the explorer shows a partial live sample. With neither, it opens in Demo Mode. Live transactions are sampled from recent blocks and polled every 12 seconds during normal operation.

## API

All routes accept GET and return `{ data, fetchedAt }` on success or `{ error, fetchedAt }` on failure. Amounts are atomic-unit strings in API responses.

| Route | Returns |
| --- | --- |
| `/api/health`, `/api/networks` | Provider availability |
| `/api/networks/{chain}/metrics` | Recent throughput, block or slot, and interval |
| `/api/transactions?chain=all&limit=20` | Sampled transactions with cursor pagination |
| `/api/transactions/{chain}/{id}` | Events for a transaction |
| `/api/wallets/{chain}/{address}` | Native token balance |
| `/api/wallets/{chain}/{address}/transactions?limit=8` | Wallet history with cursor pagination |

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` to validate changes. For Vercel, use the Next.js preset and configure the same server-side environment variables.

Shared UI components are in `components/ui`, design tokens are in `app/globals.css`, and the backend providers are in `lib/backend`.

