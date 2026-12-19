import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "../app/api/[...path]/route";
import { formatAtomic, liveTransaction, walletsFromFeed } from "../lib/blockchain/live";
import type { Tx } from "../lib/backend/core";

const address = "11111111111111111111111111111111";
const receiver = "So11111111111111111111111111111111111111112";
const signature = "3" + "1".repeat(86);
const ethereumAddress = "0xd8da6bf26964af9d7eed9e03e53415d37aa96045";

function get(path: string, query = "") {
  return GET(new Request(`http://orbit.test/api/${path}${query}`), {
    params: Promise.resolve({ path: path.split("/") }),
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("live backend integration", () => {
  it("serves a live Solana feed, metrics, and exact balance through the app API", async () => {
    vi.stubEnv("SOLANA_RPC_URL", "https://solana.orbit.test");
    const parsed = {
      transaction: {
        signatures: [signature],
        message: {
          accountKeys: [address, receiver],
          instructions: [{ program: "system", parsed: { type: "transfer", info: {
            source: address, destination: receiver, lamports: 2500,
          } } }],
        },
      },
      meta: { err: null },
      slot: 118,
      blockTime: 1700000000,
    };
    const results: Record<string, unknown> = {
      getSlot: 120,
      getBlocks: [113, 118],
      getBlock: { transactions: [parsed], blockTime: parsed.blockTime },
      getRecentPerformanceSamples: [{ samplePeriodSecs: 10, numNonVoteTransactions: 3200, numSlots: 24 }],
      getBalance: { value: "18446744073709551615" },
      getSignaturesForAddress: [{ signature }],
      getTransaction: parsed,
    };
    vi.stubGlobal("fetch", vi.fn(async (_url: string, request: RequestInit) => {
      const { method } = JSON.parse(String(request.body)) as { method: string };
      if (!(method in results)) throw new Error("Unexpected RPC method " + method);
      return Response.json({ jsonrpc: "2.0", id: 1, result: results[method] });
    }));

    const feed = await get("transactions", "?chain=solana");
    expect(feed.status).toBe(200);
    const { data } = await feed.json() as { data: { items: Tx[] } };
    const activity = data.items.map(liveTransaction);
    expect(activity[0]).toMatchObject({ hash: signature, displayAmount: "0.0000025", symbol: "SOL", status: "success" });
    expect(data.items[0]).toMatchObject({ blockOrSlot: "118", finality: "finalized" });
    expect(walletsFromFeed(activity).map((wallet) => wallet.address)).toEqual([address, receiver]);

    const metrics = await get("networks/solana/metrics");
    expect((await metrics.json()).data).toMatchObject({ latest: "120", tps: 320 });
    const balance = await get("wallets/solana/" + address);
    expect((await balance.json()).data).toMatchObject({ balanceAtomic: "18446744073709551615", decimals: 9 });
    const history = await get(`wallets/solana/${address}/transactions`, "?limit=8");
    expect((await history.json()).data.items[0]).toMatchObject({ transactionId: signature });
  });

  it("serves a sampled Solana feed when the provider rejects full block reads", async () => {
    vi.stubEnv("SOLANA_RPC_URL", "https://solana.orbit.test");
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 30_000);
    const fallbackSignature = "4" + "1".repeat(86);
    const rpc = vi.fn(async (_url: string, request: RequestInit) => {
      const { method, params } = JSON.parse(String(request.body)) as { method: string; params: unknown[] };
      if (method === "getBlock") {
        return Response.json({ jsonrpc: "2.0", id: 1, error: { code: -32004, message: "Block unavailable" } });
      }
      const results: Record<string, unknown> = {
        getSlot: 900,
        getBlocks: [880, 895],
        getSignaturesForAddress: [{ signature: fallbackSignature }],
        getTransaction: {
          slot: 898,
          blockTime: 1700000000,
          transaction: {
            signatures: [fallbackSignature],
            message: { accountKeys: [address], instructions: [] },
          },
          meta: { err: null },
        },
      };
      if (method === "getSignaturesForAddress") {
        expect(params).toEqual(["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", { commitment: "confirmed", limit: 8 }]);
      }
      if (!(method in results)) throw new Error("Unexpected RPC method " + method);
      return Response.json({ jsonrpc: "2.0", id: 1, result: results[method] });
    });
    vi.stubGlobal("fetch", rpc);

    const response = await get("transactions", "?chain=solana");
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({
      sampled: true,
      unavailable: [],
      items: [{ transactionId: fallbackSignature, chain: "solana", blockOrSlot: "898" }],
    });
    expect(rpc).toHaveBeenCalledTimes(5);
  });

  it("serves Ethereum native balances through the bundled provider", async () => {
    vi.stubEnv("ETHEREUM_RPC_URL", "https://ethereum.orbit.test");
    vi.stubGlobal("fetch", vi.fn(async (_url: string, request: RequestInit) => {
      const { method, id } = JSON.parse(String(request.body)) as { method: string; id: number };
      expect(method).toBe("eth_getBalance");
      return Response.json({ jsonrpc: "2.0", id, result: "0x1000000000000000" });
    }));
    const response = await get("wallets/ethereum/" + ethereumAddress);
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ balanceAtomic: "1152921504606846976", decimals: 18 });
  });

  it("formats atomic numbers without losing precision", () => {
    expect(formatAtomic("18446744073709551615", 9)).toBe("18,446,744,073.709551615");
    expect(formatAtomic("0000", 18)).toBe("0");
  });
});
