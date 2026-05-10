import { PublicKey } from "@solana/web3.js";

export const AEGIS_PROGRAM_ID = new PublicKey(
  "DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA"
);

export const PROTOCOL_PDA = new PublicKey(
  "5cn9LVx8GQ64RVr1K9AeL1AFXJbhutcffXS2vBShVUeP"
);

export const PROTOCOL_VAULT_PDA = new PublicKey(
  "Bcw3AafD8Jy9nLW8Aq9v8y5Pc3PsqPN6aurrok2QTV6h"
);

export const PYTH_SOL_USD_FEED_ID =
  "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d";

export const DEVNET_RPC = "https://api.devnet.solana.com";

export const HELIUS_DEVNET = process.env.HELIUS_RPC || DEVNET_RPC;

// PDA seeds
export const SEED_PROTOCOL = Buffer.from("protocol");
export const SEED_ESCROW = Buffer.from("escrow");
export const SEED_VAULT = Buffer.from("vault");
export const SEED_REPUTATION = Buffer.from("reputation");
export const SEED_VERIFICATION = Buffer.from("verification");
export const SEED_PROTOCOL_VAULT = Buffer.from("protocol_vault");
export const SEED_POLICY = Buffer.from("policy");

// Protocol constants
export const MIN_STAKE_LAMPORTS = 2_000_000_000; // 2 SOL
export const DEFAULT_FEE_BPS = 5; // 0.05%
export const INITIAL_REPUTATION = 1000;
export const BAN_THRESHOLD = 100;
export const PRICE_TOLERANCE_BPS = 100; // 1%
