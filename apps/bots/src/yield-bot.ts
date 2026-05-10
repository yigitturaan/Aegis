import "dotenv/config";
import { PublicKey } from "@solana/web3.js";
import {
  ClaimAction,
  AgentClaim,
  generateIntentId,
  canonicalClaimHash,
} from "@aegis-protocol/sdk";
import { loadOrCreateKeypair } from "./shared/keys";
import { createClient } from "./shared/client";
import { createLogger } from "./shared/logger";
import { getPythSolPrice } from "./shared/pyth";
import { runLoop } from "./shared/loop";
import {
  PYTH_SOL_USD_FEED_ID,
  PYTH_PRICE_ACCOUNT,
  KAMINO_PROGRAM_ID,
} from "./shared/config";

const log = createLogger("yield");
const agentKp = loadOrCreateKeypair("yield-bot");
const client = createClient(agentKp);

let demoUserPubkey: PublicKey | null = null;
let tokenMint: PublicKey | null = null;
let userTokenAccount: PublicKey | null = null;

// Mock APY data — in production, parse Kamino vault state
function getMockKaminoAPY(): number {
  // Simulate APY between 3% and 8%
  return 3 + Math.random() * 5;
}

async function tick(signal: AbortSignal) {
  const apy = getMockKaminoAPY();
  const price = await getPythSolPrice();
  const priceNum = Number(price) / 1e6;

  log.info(`Kamino USDC APY=${apy.toFixed(2)}% SOL=$${priceNum.toFixed(2)}`);

  if (apy < 5.0) {
    log.info("APY below 5% threshold — skipping deposit");
    return;
  }

  if (!demoUserPubkey || !tokenMint || !userTokenAccount) {
    log.info(
      `Decision: DEPOSIT (APY=${apy.toFixed(1)}%) — no active escrow, demo idle`
    );
    return;
  }

  const intentId = generateIntentId();
  const now = Math.floor(Date.now() / 1000);

  const claim: AgentClaim = {
    intentId: new Uint8Array(intentId),
    action: ClaimAction.LendDeposit,
    protocol: KAMINO_PROGRAM_ID,
    priceFeed: new Uint8Array(PYTH_SOL_USD_FEED_ID),
    claimedPrice: price,
    expectedOutputMin: 1_000_000n,
    expiry: BigInt(now + 300),
    timestamp: BigInt(now),
    nonce: BigInt(Date.now()),
    reasoning: `Kamino USDC vault APY=${apy.toFixed(2)}%, above 5% threshold`,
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
      jupiterProgram: KAMINO_PROGRAM_ID,
    });

    log.success("Yield deposit APPROVED", { apy: apy.toFixed(2) });
  } catch (err: any) {
    log.error(`Deposit failed: ${err.message}`);
  }
}

async function main() {
  log.info(`Agent: ${agentKp.publicKey.toBase58()}`);
  log.info("Starting YieldBot — monitors Kamino USDC APY, deposits when >5%");

  const rep = await client.getReputation(agentKp.publicKey);
  if (!rep) {
    log.warn("Agent not registered. Run 'pnpm seed' first.");
  } else {
    log.info(`Reputation: score=${rep.score}, stake=${rep.stake.toString()}`);
  }

  await runLoop("yield", 60_000, tick);
}

main().catch((e) => log.error(e.message));

export { main as runYieldBot };
