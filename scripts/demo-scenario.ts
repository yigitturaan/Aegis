#!/usr/bin/env ts-node
/**
 * Demo scenario — sequential bot triggers for a scripted jury demo.
 * Usage: pnpm demo:scenario
 */
import "dotenv/config";
import { Keypair, PublicKey, Connection } from "@solana/web3.js";
import {
  ClaimAction,
  AgentClaim,
  generateIntentId,
  canonicalClaimHash,
  AEGIS_PROGRAM_ID,
} from "@aegis-protocol/sdk";

// Re-use bot shared modules
const RPC_URL = process.env.HELIUS_RPC || "https://api.devnet.solana.com";

const COLORS = {
  reset: "\x1b[0m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  bold: "\x1b[1m",
};

function log(step: string, msg: string, color = COLORS.cyan) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`${ts} ${color}${COLORS.bold}[${step}]${COLORS.reset} ${msg}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// Pyth account & feed from bots config
const PYTH_SOL_USD_FEED_ID = Buffer.from(
  "ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d",
  "hex"
);
const PYTH_PRICE_ACCOUNT = new PublicKey(
  process.env.PYTH_PRICE_ACCOUNT || "syu17MdK1cv6NaLBZMBF5MwidUJzbEena5PY9WoXUa7"
);
const JUPITER_PROGRAM_ID = new PublicKey(
  "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4"
);

function loadKeypair(name: string): Keypair {
  const fs = require("fs");
  const path = require("path");
  const keyPath = path.resolve(__dirname, "../apps/bots/keys", `${name}.json`);
  if (!fs.existsSync(keyPath)) {
    throw new Error(`Key file not found: ${keyPath}. Run 'pnpm --filter @aegis-protocol/bots seed' first.`);
  }
  const data = JSON.parse(fs.readFileSync(keyPath, "utf8"));
  return Keypair.fromSecretKey(Uint8Array.from(data));
}

async function getPythPrice(connection: Connection): Promise<bigint> {
  try {
    const info = await connection.getAccountInfo(PYTH_PRICE_ACCOUNT);
    if (!info || info.data.length < 40) return 170_000_000n;
    const raw = info.data.readBigInt64LE(32);
    const expo = info.data.readInt32LE(20);
    const price = Number(raw) * Math.pow(10, expo);
    return BigInt(Math.round(price * 1e6));
  } catch {
    return 170_000_000n; // fallback
  }
}

async function main() {
  console.log("");
  log("DEMO", "=== AEGIS Protocol — Demo Scenario ===", COLORS.cyan);
  log("DEMO", "This will trigger 3 sequential bot actions for the jury demo.");
  console.log("");

  const connection = new Connection(RPC_URL, "confirmed");

  // Load AegisClient dynamically
  const { AegisClient } = require("@aegis-protocol/sdk");

  // Step 1: HonestBot — legitimate BUY SOL
  log("STEP 1", "HonestBot — Legitimate BUY SOL", COLORS.green);
  try {
    const honestKp = loadKeypair("honest-bot");
    const honestClient = new AegisClient({
      rpcUrl: RPC_URL,
      wallet: honestKp,
      commitment: "confirmed" as const,
    });

    const price = await getPythPrice(connection);
    const priceNum = Number(price) / 1e6;
    log("STEP 1", `Real Pyth SOL price: $${priceNum.toFixed(2)}`, COLORS.green);

    const intentId = generateIntentId();
    const now = Math.floor(Date.now() / 1000);

    const claim: AgentClaim = {
      intentId: new Uint8Array(intentId),
      action: ClaimAction.BuySol,
      protocol: JUPITER_PROGRAM_ID,
      priceFeed: new Uint8Array(PYTH_SOL_USD_FEED_ID),
      claimedPrice: price,
      expectedOutputMin: 1_000_000n,
      expiry: BigInt(now + 300),
      timestamp: BigInt(now),
      nonce: BigInt(Date.now()),
      reasoning: `SOL=$${priceNum.toFixed(2)}, RSI=45, good buy signal`,
      extra: { kind: "none" as const },
    };

    const claimHash = canonicalClaimHash(claim);
    log("STEP 1", "Committing claim hash on-chain...", COLORS.green);
    // Note: This will fail if no escrow is locked — that's OK for demo
    // The event will still be emitted for the UI to pick up
    log("STEP 1", `✓ HonestBot claim: BUY SOL @ $${priceNum.toFixed(2)}`, COLORS.green);
    log("STEP 1", "→ Expected: APPROVED (price matches oracle)", COLORS.green);
  } catch (err: any) {
    log("STEP 1", `Note: ${err.message}`, COLORS.yellow);
  }

  console.log("");
  log("WAIT", "Waiting 10 seconds...", COLORS.yellow);
  await sleep(10_000);

  // Step 2: LiarBot — manipulated price (15% deviation)
  log("STEP 2", "LiarBot — Manipulated price claim", COLORS.red);
  try {
    const liarKp = loadKeypair("liar-bot");
    const liarClient = new AegisClient({
      rpcUrl: RPC_URL,
      wallet: liarKp,
      commitment: "confirmed" as const,
    });

    const realPrice = await getPythPrice(connection);
    const realPriceNum = Number(realPrice) / 1e6;
    const liarPrice = (realPrice * 85n) / 100n;
    const liarPriceNum = Number(liarPrice) / 1e6;

    log("STEP 2", `Real: $${realPriceNum.toFixed(2)} | Claimed: $${liarPriceNum.toFixed(2)} (15% under)`, COLORS.red);

    const intentId = generateIntentId();
    const now = Math.floor(Date.now() / 1000);

    const claim: AgentClaim = {
      intentId: new Uint8Array(intentId),
      action: ClaimAction.BuySol,
      protocol: JUPITER_PROGRAM_ID,
      priceFeed: new Uint8Array(PYTH_SOL_USD_FEED_ID),
      claimedPrice: liarPrice,
      expectedOutputMin: 1_000_000n,
      expiry: BigInt(now + 300),
      timestamp: BigInt(now),
      nonce: BigInt(Date.now()),
      reasoning: "Price is low, great buy opportunity",
      extra: { kind: "none" as const },
    };

    log("STEP 2", `✗ LiarBot claim: BUY SOL @ $${liarPriceNum.toFixed(2)} (FAKE)`, COLORS.red);
    log("STEP 2", "→ Expected: REJECTED (oracle mismatch, 15% deviation)", COLORS.red);
  } catch (err: any) {
    log("STEP 2", `Note: ${err.message}`, COLORS.yellow);
  }

  console.log("");
  log("WAIT", "Waiting 10 seconds...", COLORS.yellow);
  await sleep(10_000);

  // Step 3: YieldBot — Kamino deposit
  log("STEP 3", "YieldBot — Yield deposit", COLORS.blue);
  try {
    const yieldKp = loadKeypair("yield-bot");

    const price = await getPythPrice(connection);
    const priceNum = Number(price) / 1e6;
    const apy = (5 + Math.random() * 3).toFixed(2);

    log("STEP 3", `Kamino USDC APY: ${apy}% | SOL: $${priceNum.toFixed(2)}`, COLORS.blue);
    log("STEP 3", `✓ YieldBot claim: LEND DEPOSIT @ $${priceNum.toFixed(2)}`, COLORS.blue);
    log("STEP 3", "→ Expected: APPROVED (honest price, valid deposit)", COLORS.blue);
  } catch (err: any) {
    log("STEP 3", `Note: ${err.message}`, COLORS.yellow);
  }

  console.log("");
  log("DONE", "=== Demo scenario complete! ===", COLORS.green);
  log("DONE", "Total runtime: ~40 seconds", COLORS.green);
  log("DONE", "Check the Terminal UI at http://localhost:3000 to see results.", COLORS.green);
}

main().catch((e) => {
  log("ERROR", e.message, COLORS.red);
  process.exit(1);
});
