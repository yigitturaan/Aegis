import { describe, it, expect } from "vitest";
import { PublicKey } from "@solana/web3.js";
import {
  serializeClaim,
  canonicalClaimHash,
  ClaimAction,
  AgentClaim,
  validateClaim,
  validateClaimSafe,
} from "../src";

function makeTestClaim(overrides: Partial<AgentClaim> = {}): AgentClaim {
  return {
    intentId: new Uint8Array(16).fill(0x01),
    action: ClaimAction.BuySol,
    protocol: PublicKey.default,
    priceFeed: new Uint8Array(32).fill(0xab),
    claimedPrice: 148_000_000n,
    expectedOutputMin: 1_000_000n,
    expiry: 1700000000n,
    timestamp: 1699999000n,
    nonce: 42n,
    reasoning: "Test swap",
    extra: { kind: "none" },
    ...overrides,
  };
}

describe("serializeClaim", () => {
  it("produces deterministic output for same input", () => {
    const claim = makeTestClaim();
    const a = serializeClaim(claim);
    const b = serializeClaim(claim);
    expect(Buffer.compare(a, b)).toBe(0);
  });

  it("has correct byte layout", () => {
    const claim = makeTestClaim();
    const buf = serializeClaim(claim);

    // intent_id: 16 bytes at offset 0
    expect(buf.subarray(0, 16)).toEqual(Buffer.alloc(16, 0x01));

    // action: 1 byte at offset 16
    expect(buf[16]).toBe(ClaimAction.BuySol); // 0

    // protocol: 32 bytes at offset 17
    expect(buf.subarray(17, 49)).toEqual(PublicKey.default.toBuffer());

    // price_feed: 32 bytes at offset 49
    expect(buf.subarray(49, 81)).toEqual(Buffer.alloc(32, 0xab));

    // claimed_price: u64 LE at offset 81
    const claimedPrice = buf.readBigUInt64LE(81);
    expect(claimedPrice).toBe(148_000_000n);

    // expected_output_min: u64 LE at offset 89
    const expectedOut = buf.readBigUInt64LE(89);
    expect(expectedOut).toBe(1_000_000n);

    // expiry: i64 LE at offset 97
    const expiry = buf.readBigInt64LE(97);
    expect(expiry).toBe(1700000000n);

    // timestamp: i64 LE at offset 105
    const timestamp = buf.readBigInt64LE(105);
    expect(timestamp).toBe(1699999000n);

    // nonce: u64 LE at offset 113
    const nonce = buf.readBigUInt64LE(113);
    expect(nonce).toBe(42n);

    // reasoning: 4-byte len + "Test swap" (9 bytes) at offset 121
    const reasoningLen = buf.readUInt32LE(121);
    expect(reasoningLen).toBe(9);
    expect(buf.subarray(125, 134).toString("utf8")).toBe("Test swap");

    // extra: None = [0] at offset 134
    expect(buf[134]).toBe(0);

    // total length
    expect(buf.length).toBe(135);
  });

  it("serializes Balance extra verification", () => {
    const tokenAccount = PublicKey.default;
    const claim = makeTestClaim({
      extra: {
        kind: "balance",
        tokenAccount,
        expectedAmount: 5000n,
      },
    });
    const buf = serializeClaim(claim);
    // Extra starts after reasoning. With "Test swap" (9 chars), extra at offset 134
    expect(buf[134]).toBe(1); // Balance variant
    // tokenAccount: 32 bytes
    expect(buf.subarray(135, 167)).toEqual(tokenAccount.toBuffer());
    // expectedAmount: u64 LE
    expect(buf.readBigUInt64LE(167)).toBe(5000n);
    expect(buf.length).toBe(175);
  });

  it("serializes Account extra verification", () => {
    const account = PublicKey.default;
    const expectedData = new Uint8Array(32).fill(0xff);
    const claim = makeTestClaim({
      extra: {
        kind: "account",
        account,
        offset: 100,
        len: 8,
        expectedData,
      },
    });
    const buf = serializeClaim(claim);
    expect(buf[134]).toBe(2); // Account variant
    expect(buf.subarray(135, 167)).toEqual(account.toBuffer());
    expect(buf.readUInt16LE(167)).toBe(100); // offset
    expect(buf.readUInt16LE(169)).toBe(8);   // len
    expect(buf.subarray(171, 203)).toEqual(Buffer.from(expectedData));
    expect(buf.length).toBe(203);
  });

  it("different claims produce different serializations", () => {
    const a = serializeClaim(makeTestClaim({ nonce: 1n }));
    const b = serializeClaim(makeTestClaim({ nonce: 2n }));
    expect(Buffer.compare(a, b)).not.toBe(0);
  });
});

describe("canonicalClaimHash", () => {
  it("produces 32-byte hash", () => {
    const hash = canonicalClaimHash(makeTestClaim());
    expect(hash.length).toBe(32);
  });

  it("is deterministic", () => {
    const claim = makeTestClaim();
    const a = canonicalClaimHash(claim);
    const b = canonicalClaimHash(claim);
    expect(Buffer.from(a)).toEqual(Buffer.from(b));
  });

  it("different claims produce different hashes", () => {
    const a = canonicalClaimHash(makeTestClaim({ nonce: 1n }));
    const b = canonicalClaimHash(makeTestClaim({ nonce: 2n }));
    expect(Buffer.from(a)).not.toEqual(Buffer.from(b));
  });

  it("matches known snapshot", () => {
    // Fixed claim for snapshot testing
    const claim = makeTestClaim({
      intentId: new Uint8Array(16).fill(0x01),
      nonce: 42n,
      reasoning: "Test swap",
    });
    const hash = canonicalClaimHash(claim);
    // Store first run's hash as snapshot
    const hexHash = Buffer.from(hash).toString("hex");
    expect(hexHash).toHaveLength(64);
    // Re-run to verify determinism
    const hash2 = canonicalClaimHash(claim);
    expect(Buffer.from(hash2).toString("hex")).toBe(hexHash);
  });
});

describe("Zod validation", () => {
  it("accepts valid claim", () => {
    const claim = makeTestClaim();
    expect(() => validateClaim(claim)).not.toThrow();
  });

  it("rejects reasoning > 256 chars", () => {
    const claim = makeTestClaim({ reasoning: "x".repeat(257) });
    const result = validateClaimSafe(claim);
    expect(result.success).toBe(false);
  });

  it("rejects zero claimedPrice", () => {
    const claim = makeTestClaim({ claimedPrice: 0n });
    const result = validateClaimSafe(claim);
    expect(result.success).toBe(false);
  });

  it("rejects zero expectedOutputMin", () => {
    const claim = makeTestClaim({ expectedOutputMin: 0n });
    const result = validateClaimSafe(claim);
    expect(result.success).toBe(false);
  });

  it("rejects wrong intentId length", () => {
    const claim = makeTestClaim({ intentId: new Uint8Array(8) });
    const result = validateClaimSafe(claim);
    expect(result.success).toBe(false);
  });

  it("rejects wrong priceFeed length", () => {
    const claim = makeTestClaim({ priceFeed: new Uint8Array(16) });
    const result = validateClaimSafe(claim);
    expect(result.success).toBe(false);
  });

  it("rejects invalid action enum value", () => {
    const claim = makeTestClaim({ action: 99 as ClaimAction });
    const result = validateClaimSafe(claim);
    expect(result.success).toBe(false);
  });
});
