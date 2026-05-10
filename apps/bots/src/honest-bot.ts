import "dotenv/config";
import { PublicKey } from "@solana/web3.js";
import {
  ClaimAction,
  AgentClaim,
  generateIntentId,
  canonicalClaimHash,
  serializeClaim,
  findEscrowPda,
  findVaultPda,
  findReputationPda,
  findVerificationPda,
  findPolicyConfigPda,
  findProtocolPda,
  findProtocolVaultPda,
  AEGIS_PROGRAM_ID,
} from "@aegis-protocol/sdk";
import { loadOrCreateKeypair } from "./shared/keys";
import { createClient } from "./shared/client";
import { createLogger } from "./shared/logger";
import { getPythSolPrice, calculateRSI } from "./shared/pyth";
import { runLoop } from "./shared/loop";
import {
  PYTH_SOL_USD_FEED_ID,
  PYTH_PRICE_ACCOUNT,
  JUPITER_PROGRAM_ID,
} from "./shared/config";

const log = createLogger("honest");
const agentKp = loadOrCreateKeypair("honest-bot");
const client = createClient(agentKp);

const priceHistory: number[] = [];
let demoUserPubkey: PublicKey | null = null;
let tokenMint: PublicKey | null = null;
let userTokenAccount: PublicKey | null = null;

async function tick(signal: AbortSignal) {
  const price = await getPythSolPrice();
  const priceNum = Number(price) / 1e6;
  priceHistory.push(priceNum);
  if (priceHistory.length > 20) priceHistory.shift();

  const rsi = calculateRSI(priceHistory);
  log.info(`SOL=$${priceNum.toFixed(2)} RSI=${rsi.toFixed(1)}`);

  // For demo: always try a BuySol action
  let action = ClaimAction.BuySol;
  if (rsi > 70) action = ClaimAction.SellSol;

  // In demo mode, we log the decision but skip on-chain tx if no user escrow exists
  if (!demoUserPubkey || !tokenMint || !userTokenAccount) {
    log.info(
      `Decision: ${action === ClaimAction.BuySol ? "BUY" : "SELL"} (no active escrow — demo idle)`
    );
    return;
  }

  const intentId = generateIntentId();
  const now = Math.floor(Date.now() / 1000);

  const claim: AgentClaim = {
    intentId: new Uint8Array(intentId),
    action,
    protocol: JUPITER_PROGRAM_ID,
    priceFeed: new Uint8Array(PYTH_SOL_USD_FEED_ID),
    claimedPrice: price,
    expectedOutputMin: 1_000_000n,
    expiry: BigInt(now + 300),
    timestamp: BigInt(now),
    nonce: BigInt(Date.now()),
    reasoning: `RSI=${rsi.toFixed(0)}, SOL=$${priceNum.toFixed(2)}, honest signal`,
    extra: { kind: "none" },
  };

  try {
    const claimHash = canonicalClaimHash(claim);

    // Commit
    await client.commit({
      intentId,
      claimHash,
      escrowOwner: demoUserPubkey,
    });
    log.info("Committed claim hash");

    // Verify & Execute
    await client.verifyAndExecute({
      intentId,
      claim,
      escrowOwner: demoUserPubkey,
      ownerTokenAccount: userTokenAccount,
      ownerDestTokenAccount: userTokenAccount,
      tokenMint,
      pythPriceUpdate: PYTH_PRICE_ACCOUNT,
      jupiterProgram: JUPITER_PROGRAM_ID,
    });

    log.success("Verification APPROVED", {
      price: priceNum,
      action: action === ClaimAction.BuySol ? "BUY" : "SELL",
    });
  } catch (err: any) {
    log.error(`Verification failed: ${err.message}`);
  }
}

async function main() {
  log.info(`Agent: ${agentKp.publicKey.toBase58()}`);
  log.info("Starting HonestBot — real Pyth prices, honest claims");

  // Check if registered
  const rep = await client.getReputation(agentKp.publicKey);
  if (!rep) {
    log.warn("Agent not registered. Run 'pnpm seed' first.");
  } else {
    log.info(`Reputation: score=${rep.score}, stake=${rep.stake.toString()}`);
  }

  await runLoop("honest", 30_000, tick);
}

main().catch((e) => log.error(e.message));

export { main as runHonestBot };
