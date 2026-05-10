import * as anchor from "@coral-xyz/anchor";
import {
  PublicKey,
  Keypair,
  SystemProgram,
  Connection,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  createMint,
  createAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
  getAccount,
} from "@solana/spl-token";
import { createHash } from "crypto";

// ─── Constants ───
export const PROGRAM_ID = new PublicKey(
  "DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA"
);
export const PYTH_RECEIVER_PROGRAM_ID = new PublicKey(
  "rec5EKMGg6MxZYaMdyBfgwp4d5rB9T1VQH5pJv5LtFJ"
);

export const SEED_PROTOCOL = Buffer.from("protocol");
export const SEED_ESCROW = Buffer.from("escrow");
export const SEED_VAULT = Buffer.from("vault");
export const SEED_REPUTATION = Buffer.from("reputation");
export const SEED_VERIFICATION = Buffer.from("verification");
export const SEED_PROTOCOL_VAULT = Buffer.from("protocol_vault");
export const SEED_POLICY = Buffer.from("policy");

export const MIN_STAKE = 2_000_000_000; // 2 SOL in lamports
export const USDC_DECIMALS = 6;

// ─── PDA Helpers ───
export function protocolPda(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([SEED_PROTOCOL], PROGRAM_ID);
}

export function escrowPda(
  intentId: Buffer,
  owner: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_ESCROW, intentId, owner.toBuffer()],
    PROGRAM_ID
  );
}

export function vaultPda(mint: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_VAULT, mint.toBuffer()],
    PROGRAM_ID
  );
}

export function reputationPda(agent: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_REPUTATION, agent.toBuffer()],
    PROGRAM_ID
  );
}

export function verificationPda(
  intentId: Buffer,
  agent: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_VERIFICATION, intentId, agent.toBuffer()],
    PROGRAM_ID
  );
}

export function protocolVaultPda(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([SEED_PROTOCOL_VAULT], PROGRAM_ID);
}

export function policyPda(
  owner: PublicKey,
  agent: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_POLICY, owner.toBuffer(), agent.toBuffer()],
    PROGRAM_ID
  );
}

// ─── AgentClaim Borsh Serialization (Canonical Order v3) ───
export enum ClaimAction {
  BuySol = 0,
  SellSol = 1,
  Stake = 2,
  Unstake = 3,
  LendDeposit = 4,
  LendWithdraw = 5,
  Rebalance = 6,
  LpDeposit = 7,
  LpWithdraw = 8,
}

export interface AgentClaim {
  intentId: Buffer; // 16 bytes
  action: ClaimAction;
  protocol: PublicKey; // 32 bytes
  priceFeed: Buffer; // 32 bytes
  claimedPrice: bigint;
  expectedOutputMin: bigint;
  expiry: bigint;
  timestamp: bigint;
  nonce: bigint;
  reasoning: string;
  extra: ExtraVerification;
}

export type ExtraVerification =
  | { type: "none" }
  | { type: "balance"; tokenAccount: PublicKey; expectedAmount: bigint }
  | {
      type: "account";
      account: PublicKey;
      offset: number;
      len: number;
      expectedData: Buffer;
    };

export function serializeClaim(claim: AgentClaim): Buffer {
  const parts: Buffer[] = [];

  // intent_id: [u8; 16]
  parts.push(claim.intentId);

  // action: u8 enum
  parts.push(Buffer.from([claim.action]));

  // protocol: Pubkey [32]
  parts.push(claim.protocol.toBuffer());

  // price_feed: [u8; 32]
  parts.push(claim.priceFeed);

  // claimed_price: u64 LE
  parts.push(u64ToBuffer(claim.claimedPrice));

  // expected_output_min: u64 LE
  parts.push(u64ToBuffer(claim.expectedOutputMin));

  // expiry: i64 LE
  parts.push(i64ToBuffer(claim.expiry));

  // timestamp: i64 LE
  parts.push(i64ToBuffer(claim.timestamp));

  // nonce: u64 LE
  parts.push(u64ToBuffer(claim.nonce));

  // reasoning: String (4-byte len + utf8)
  const reasoningBytes = Buffer.from(claim.reasoning, "utf8");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(reasoningBytes.length, 0);
  parts.push(lenBuf);
  parts.push(reasoningBytes);

  // extra: ExtraVerification enum
  parts.push(serializeExtra(claim.extra));

  return Buffer.concat(parts);
}

function serializeExtra(extra: ExtraVerification): Buffer {
  if (extra.type === "none") {
    return Buffer.from([0]);
  } else if (extra.type === "balance") {
    return Buffer.concat([
      Buffer.from([1]),
      extra.tokenAccount.toBuffer(),
      u64ToBuffer(extra.expectedAmount),
    ]);
  } else {
    return Buffer.concat([
      Buffer.from([2]),
      extra.account.toBuffer(),
      u16ToBuffer(extra.offset),
      u16ToBuffer(extra.len),
      extra.expectedData,
    ]);
  }
}

export function canonicalClaimHash(claim: AgentClaim): Buffer {
  const serialized = serializeClaim(claim);
  return createHash("sha256").update(serialized).digest();
}

// ─── Mock Pyth PriceUpdateV2 ───
export function createMockPythPriceUpdateData(
  feedId: Buffer,
  price: bigint,
  conf: bigint,
  exponent: number,
  publishTime: bigint
): Buffer {
  // PriceUpdateV2 layout:
  // discriminator: 8 bytes (Anchor account discriminator)
  // write_authority: 32 bytes (Pubkey)
  // verification_level: 1 byte (tag=1 for Full)
  // PriceFeedMessage: feed_id(32) + price(i64) + conf(u64) + exponent(i32)
  //   + publish_time(i64) + prev_publish_time(i64) + ema_price(i64) + ema_conf(u64)
  // posted_slot: u64

  const buf = Buffer.alloc(8 + 32 + 1 + 84 + 8);

  // Discriminator for PriceUpdateV2 (from pyth receiver)
  const disc = Buffer.from([
    0x22, 0x5e, 0xfe, 0xb8, 0xbb, 0x0c, 0x61, 0x75,
  ]);
  disc.copy(buf, 0);

  // write_authority: zero (any)
  // offset 8..40 stays zero

  // verification_level: Full = 1
  buf[40] = 1;

  // PriceFeedMessage starts at offset 41
  let offset = 41;
  feedId.copy(buf, offset);
  offset += 32;

  // price: i64 LE
  buf.writeBigInt64LE(price, offset);
  offset += 8;

  // conf: u64 LE
  buf.writeBigUInt64LE(conf, offset);
  offset += 8;

  // exponent: i32 LE
  buf.writeInt32LE(exponent, offset);
  offset += 4;

  // publish_time: i64 LE
  buf.writeBigInt64LE(publishTime, offset);
  offset += 8;

  // prev_publish_time: i64 LE
  buf.writeBigInt64LE(publishTime - 1n, offset);
  offset += 8;

  // ema_price: i64 LE
  buf.writeBigInt64LE(price, offset);
  offset += 8;

  // ema_conf: u64 LE
  buf.writeBigUInt64LE(conf, offset);
  offset += 8;

  // posted_slot: u64 LE
  buf.writeBigUInt64LE(100n, offset);

  return buf;
}

export async function createMockPythAccount(
  connection: Connection,
  payer: Keypair,
  feedId: Buffer,
  price: bigint,
  exponent: number,
  publishTime?: bigint
): Promise<Keypair> {
  const pythAccount = Keypair.generate();
  const now = publishTime ?? BigInt(Math.floor(Date.now() / 1000));

  const data = createMockPythPriceUpdateData(
    feedId,
    price,
    1000n, // conf
    exponent,
    now
  );

  const space = data.length;
  const lamports = await connection.getMinimumBalanceForRentExemption(space);

  const tx = new anchor.web3.Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer.publicKey,
      newAccountPubkey: pythAccount.publicKey,
      lamports,
      space,
      programId: PYTH_RECEIVER_PROGRAM_ID,
    })
  );

  await anchor.web3.sendAndConfirmTransaction(connection, tx, [
    payer,
    pythAccount,
  ]);

  // Write mock data using setAccountInfo (local validator only)
  // Since we can't directly write data to an account owned by another program
  // on localnet, we use a different approach: create the account with the
  // correct owner via the system program's assign isn't possible either.
  //
  // For local validator testing, we'll use the provider's connection to
  // directly set account data. This only works with bankrun or when we
  // have validator access.
  //
  // ALTERNATIVE: For anchor test (local validator), we create the account
  // owned by the Pyth program using a test fixture approach.

  return pythAccount;
}

// ─── Utility Functions ───
export async function airdrop(
  connection: Connection,
  to: PublicKey,
  lamports: number
): Promise<void> {
  const sig = await connection.requestAirdrop(to, lamports);
  await connection.confirmTransaction(sig, "confirmed");
}

export async function createMintAndAtas(
  connection: Connection,
  payer: Keypair,
  decimals: number,
  ...owners: PublicKey[]
): Promise<{ mint: PublicKey; atas: PublicKey[] }> {
  const mint = await createMint(
    connection,
    payer,
    payer.publicKey,
    null,
    decimals
  );

  const atas: PublicKey[] = [];
  for (const owner of owners) {
    const ata = await createAccount(connection, payer, mint, owner);
    atas.push(ata);
  }

  return { mint, atas };
}

export async function mintTokens(
  connection: Connection,
  payer: Keypair,
  mint: PublicKey,
  destination: PublicKey,
  amount: bigint
): Promise<void> {
  await mintTo(connection, payer, mint, destination, payer, amount);
}

export function generateIntentId(): Buffer {
  const buf = Buffer.alloc(16);
  for (let i = 0; i < 16; i++) {
    buf[i] = Math.floor(Math.random() * 256);
  }
  return buf;
}

export function u64ToBuffer(value: bigint): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(value, 0);
  return buf;
}

export function i64ToBuffer(value: bigint): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigInt64LE(value, 0);
  return buf;
}

export function u16ToBuffer(value: number): Buffer {
  const buf = Buffer.alloc(2);
  buf.writeUInt16LE(value, 0);
  return buf;
}

export function makeDefaultClaim(overrides: Partial<AgentClaim> = {}): AgentClaim {
  const now = Math.floor(Date.now() / 1000);
  return {
    intentId: generateIntentId(),
    action: ClaimAction.BuySol,
    protocol: PublicKey.default,
    priceFeed: Buffer.alloc(32, 0xab),
    claimedPrice: 148_000_000n, // $148 with 6 decimals
    expectedOutputMin: 1_000_000n,
    expiry: BigInt(now + 3600),
    timestamp: BigInt(now),
    nonce: 1n,
    reasoning: "Test swap SOL/USDC",
    extra: { type: "none" },
    ...overrides,
  };
}
