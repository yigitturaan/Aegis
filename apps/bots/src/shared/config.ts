import { PublicKey } from "@solana/web3.js";

export const RPC_URL =
  process.env.HELIUS_RPC || "https://api.devnet.solana.com";

export const AEGIS_PROGRAM_ID = new PublicKey(
  "DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA"
);

export const JUPITER_PROGRAM_ID = new PublicKey(
  process.env.JUPITER_PROGRAM_ID ||
    "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4"
);

export const KAMINO_PROGRAM_ID = new PublicKey(
  process.env.KAMINO_PROGRAM_ID ||
    "6LtLpnUFNByNXLyCoK9wA2MykKAmQNZKBdY8s47dehDc"
);

// Pyth SOL/USD feed ID (hex, 32 bytes)
export const PYTH_SOL_USD_FEED_ID = Buffer.from(
  "ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d",
  "hex"
);

// Pyth mock account loaded in test validator / devnet
export const PYTH_PRICE_ACCOUNT = new PublicKey(
  process.env.PYTH_PRICE_ACCOUNT ||
    "syu17MdK1cv6NaLBZMBF5MwidUJzbEena5PY9WoXUa7"
);

export const WALLET_DIR =
  process.env.WALLET_DIR || `${process.env.HOME}/.config/solana`;
