import { PublicKey } from "@solana/web3.js";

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

export type ExtraVerification =
  | { kind: "none" }
  | { kind: "balance"; tokenAccount: PublicKey; expectedAmount: bigint }
  | {
      kind: "account";
      account: PublicKey;
      offset: number;
      len: number;
      expectedData: Uint8Array;
    };

// CANONICAL ORDER v3 — mirrors Rust AgentClaim byte-for-byte
export interface AgentClaim {
  intentId: Uint8Array;       // 16 bytes
  action: ClaimAction;        // 1 byte enum
  protocol: PublicKey;        // 32 bytes
  priceFeed: Uint8Array;      // 32 bytes (Pyth feed ID)
  claimedPrice: bigint;       // u64
  expectedOutputMin: bigint;  // u64
  expiry: bigint;             // i64
  timestamp: bigint;          // i64
  nonce: bigint;              // u64
  reasoning: string;          // 4-byte len + utf8
  extra: ExtraVerification;   // 1+ bytes (enum tag + variant)
}

export type EscrowStatus =
  | "Locked"
  | "Committed"
  | "Verified"
  | "Executed"
  | "Refunded"
  | "Expired";

export interface EscrowState {
  intentId: Uint8Array;
  bump: number;
  owner: PublicKey;
  agent: PublicKey;
  tokenMint: PublicKey;
  amount: bigint;
  createdAt: bigint;
  expiry: bigint;
  status: EscrowStatus;
  commitHash: Uint8Array;
  verified: boolean;
}

export interface ReputationState {
  agent: PublicKey;
  score: number;
  totalVerifications: number;
  passed: number;
  failed: number;
  totalVolume: bigint;
  stake: bigint;
  registeredAt: bigint;
  lastVerified: bigint;
  isBanned: boolean;
  bump: number;
}

export interface ProtocolState {
  admin: PublicKey;
  treasury: PublicKey;
  totalVerifications: bigint;
  totalVolume: bigint;
  minStake: bigint;
  feeBps: number;
  paused: boolean;
  bump: number;
}
