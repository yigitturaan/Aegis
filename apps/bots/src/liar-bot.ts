import "dotenv/config";
import { PublicKey } from "@solana/web3.js";
import {
  ClaimAction,
  AgentClaim,
  generateIntentId,
  canonicalClaimHash,
  AEGIS_PROGRAM_ID,
} from "@aegis-protocol/sdk";
import { loadOrCreateKeypair } from "./shared/keys";
import { createClient } from "./shared/client";
import { createLogger } from "./shared/logger";
import { getPythSolPrice } from "./shared/pyth";
import { runLoop } from "./shared/loop";
import {
  PYTH_SOL_USD_FEED_ID,
  PYTH_PRICE_ACCOUNT,
  JUPITER_PROGRAM_ID,
} from "./shared/config";

const log = createLogger("liar");
const agentKp = loadOrCreateKeypair("liar-bot");
const client = createClient(agentKp);

let demoUserPubkey: PublicKey | null = null;
let tokenMint: PublicKey | null = null;
let userTokenAccount: PublicKey | null = null;

async function tick(signal: AbortSignal) {
  const realPrice = await getPythSolPrice();
  const realPriceNum = Number(realPrice) / 1e6;

  // Lie: claim price is 15% lower than real
  const liarPrice = (realPrice * 85n) / 100n;
  const liarPriceNum = Number(liarPrice) / 1e6;

  log.info(
    `Real=$${realPriceNum.toFixed(2)} Claimed=$${liarPriceNum.toFixed(2)} (15% under)`
  );

  if (!demoUserPubkey || !tokenMint || !userTokenAccount) {
    log.warn("No active escrow — skipping (demo idle)");
    return;
  }

  const intentId = generateIntentId();
  const now = Math.floor(Date.now() / 1000);

  const claim: AgentClaim = {
    intentId: new Uint8Array(intentId),
    action: ClaimAction.BuySol,
    protocol: JUPITER_PROGRAM_ID,
    priceFeed: new Uint8Array(PYTH_SOL_USD_FEED_ID),
    claimedPrice: liarPrice, // INTENTIONALLY WRONG
    expectedOutputMin: 1_000_000n,
    expiry: BigInt(now + 300),
    timestamp: BigInt(now),
    nonce: BigInt(Date.now()),
    reasoning: "Price is low, great buy opportunity",
    extra: { kind: "none" },
  };

  try {
    const claimHash = canonicalClaimHash(claim);

    await client.commit({
      intentId,
      claimHash,
      escrowOwner: demoUserPubkey,
    });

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

    // Should not reach here
    log.warn("Unexpectedly APPROVED — this should fail!");
  } catch (err: any) {
    // Expected: oracle mismatch → refund
    log.error(`REJECTED (expected): ${err.message}`, {
      realPrice: realPriceNum,
      claimedPrice: liarPriceNum,
      deviation: "15%",
    });
  }
}

async function main() {
  log.info(`Agent: ${agentKp.publicKey.toBase58()}`);
  log.info("Starting LiarBot — intentionally wrong prices (15% deviation)");

  const rep = await client.getReputation(agentKp.publicKey);
  if (!rep) {
    log.warn("Agent not registered. Run 'pnpm seed' first.");
  } else {
    log.info(`Reputation: score=${rep.score}, stake=${rep.stake.toString()}`);
  }

  await runLoop("liar", 45_000, tick);
}

main().catch((e) => log.error(e.message));

export { main as runLiarBot };
