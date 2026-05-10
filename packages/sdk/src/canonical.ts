import { createHash } from "crypto";
import { AgentClaim, ExtraVerification } from "./types";

// Borsh-compatible manual serialization matching Rust AgentClaim CANONICAL ORDER v3
export function serializeClaim(claim: AgentClaim): Buffer {
  const parts: Buffer[] = [];

  // intent_id: [u8; 16]
  parts.push(Buffer.from(claim.intentId));

  // action: u8 enum
  parts.push(Buffer.from([claim.action]));

  // protocol: Pubkey [u8; 32]
  parts.push(claim.protocol.toBuffer());

  // price_feed: [u8; 32]
  parts.push(Buffer.from(claim.priceFeed));

  // claimed_price: u64 LE
  parts.push(u64LE(claim.claimedPrice));

  // expected_output_min: u64 LE
  parts.push(u64LE(claim.expectedOutputMin));

  // expiry: i64 LE
  parts.push(i64LE(claim.expiry));

  // timestamp: i64 LE
  parts.push(i64LE(claim.timestamp));

  // nonce: u64 LE
  parts.push(u64LE(claim.nonce));

  // reasoning: String (4-byte LE length prefix + utf8 bytes)
  const reasoningBytes = Buffer.from(claim.reasoning, "utf8");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(reasoningBytes.length, 0);
  parts.push(lenBuf);
  parts.push(reasoningBytes);

  // extra: ExtraVerification (Borsh enum)
  parts.push(serializeExtra(claim.extra));

  return Buffer.concat(parts);
}

function serializeExtra(extra: ExtraVerification): Buffer {
  if (extra.kind === "none") {
    return Buffer.from([0]);
  } else if (extra.kind === "balance") {
    return Buffer.concat([
      Buffer.from([1]),
      extra.tokenAccount.toBuffer(),
      u64LE(extra.expectedAmount),
    ]);
  } else {
    return Buffer.concat([
      Buffer.from([2]),
      extra.account.toBuffer(),
      u16LE(extra.offset),
      u16LE(extra.len),
      Buffer.from(extra.expectedData),
    ]);
  }
}

export function canonicalClaimHash(claim: AgentClaim): Uint8Array {
  const serialized = serializeClaim(claim);
  const hash = createHash("sha256").update(serialized).digest();
  return new Uint8Array(hash);
}

// ─── Buffer Helpers ───

function u64LE(value: bigint): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(value, 0);
  return buf;
}

function i64LE(value: bigint): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigInt64LE(value, 0);
  return buf;
}

function u16LE(value: number): Buffer {
  const buf = Buffer.alloc(2);
  buf.writeUInt16LE(value, 0);
  return buf;
}
