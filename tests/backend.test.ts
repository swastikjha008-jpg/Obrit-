import { describe, it, expect, vi } from "vitest";
import { cached, rateLimit } from "../lib/backend/core";
import * as sol from "../lib/backend/solana";
import * as eth from "../lib/backend/ethereum";
import { GET } from "../app/api/[...path]/route";
const get = (p: string) => GET(new Request(`http://x/api/${p}`), { params: Promise.resolve({ path: p.split("/") }) });
const A = "11111111111111111111111111111111";

describe("orbit", () => {
  it("validates addresses", () => {
    expect(sol.isAddress(A)).toBe(true);
    expect(sol.isAddress("0".repeat(32))).toBe(false);
    expect(eth.isAddress("0x123")).toBe(false);
  });
  it("keeps large integers exact", () =>
    expect(sol.parseJson('{"v":18446744073709551615}').v).toBe("18446744073709551615"));
  it("normalizes a failed SOL transfer", () => {
    const [t] = sol.normalize({ meta: { err: {} }, transaction: { signatures: ["s"], message: { accountKeys: [A],
      instructions: [{ program: "system", parsed: { type: "transfer", info: { source: A, destination: A, lamports: 5 } } }] } } }, 1, null);
    expect(t).toMatchObject({ status: "failed", amountAtomic: "5", type: "transfer" });
  });
  it("normalizes ETH with BigInt precision", () =>
    expect(eth.normalize({ hash: "0x1", from: "a", to: "b", input: "0x", value: 10n ** 30n }, "success", null, "x").amountAtomic).toBe("1" + "0".repeat(30)));
  it("dedupes and expires cache entries", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => 1);
    await Promise.all([cached("k", 100, load), cached("k", 100, load)]);
    vi.advanceTimersByTime(101);
    await cached("k", 100, load);
    expect(load).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
  it("rate limits", () => { rateLimit("z", 1); expect(() => rateLimit("z", 1)).toThrow("Too many"); });
  it("rejects bad input and reports missing config", async () => {
    vi.stubEnv("SOLANA_RPC_URL", "");
    try {
      expect((await get("wallets/solana/bad")).status).toBe(400);
      expect((await get(`wallets/solana/${A}`)).status).toBe(503);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
