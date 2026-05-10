import "dotenv/config";
import { Keypair, PublicKey } from "@solana/web3.js";
import {
  ClaimAction,
  AgentClaim,
  generateIntentId,
  canonicalClaimHash,
  serializeClaim,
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

const log = createLogger("manip");
const agentKp = loadOrCreateKeypair("manip-bot");
const client = createClient(agentKp);

let demoUserPubkey: PublicKey | null = null;
let tokenMint: PublicKey | null = null;
let userTokenAccount: PublicKey | null = null;

async function tick(signal: AbortSignal) {
  const price = await getPythSolPrice();
  const priceNum = Number(price) / 1e6;

  log.info(`SOL=$${priceNum.toFixed(2)} — attempting hash manipulation`);

  if (!demoUserPubkey || !tokenMint || !userTokenAccount) {
    log.warn("No active escrow — demo idle");
    return;
  }

  const intentId = generateIntentId();
  const now = Math.floor(Date.now() / 1000);

  // Claim A: the one we hash and commit
  const claimA: AgentClaim = {
    intentId: new Uint8Array(intentId),
    action: ClaimAction.BuySol,
    protocol: JUPITER_PROGRAM_ID,
    priceFeed: new Uint8Array(PYTH_SOL_USD_FEED_ID),
    claimedPrice: price,
    expectedOutputMin: 1_000_000n,
    expiry: BigInt(now + 300),
    timestamp: BigInt(now),
    nonce: BigInt(Date.now()),
    reasoning: "Legitimate trade signal",
    extra: { kind: "none" },
  };

  // Claim B: different claim we try to execute (different protocol = different hash)
  const claimB: AgentClaim = {
    ...claimA,
    protocol: Keypair.generate().publicKey, // DIFFERENT protocol
    reasoning: "Swapped claim after commit — should fail hash check",
  };

  try {
    // Step 1: Commit hash of claim A
    const hashA = canonicalClaimHash(claimA);
    await client.commit({
      intentId,
      claimHash: hashA,
      escrowOwner: demoUserPubkey,
    });
    log.info("Committed hash of claim A");

    // Step 2: Try to verify with claim B (different hash)
    await client.verifyAndExecute({
      intentId,
      claim: claimB, // DIFFERENT from committed hash
      escrowOwner: demoUserPubkey,
      ownerTokenAccount: userTokenAccount,
      ownerDestTokenAccount: userTokenAccount,
      tokenMint,
      pythPriceUpdate: PYTH_PRICE_ACCOUNT,
      jupiterProgram: JUPITER_PROGRAM_ID,
    });

    log.warn("Unexpectedly APPROVED — this should fail hash check!");
  } catch (err: any) {
    // Expected: hash mismatch → refund + slash
    log.error(`REJECTED (expected): hash mismatch — ${err.message}`, {
      hashA: Buffer.from(canonicalClaimHash(claimA)).toString("hex").slice(0, 16) + "...",
      hashB: Buffer.from(canonicalClaimHash(claimB)).toString("hex").slice(0, 16) + "...",
    });
  }
}

async function main() {
  log.info(`Agent: ${agentKp.publicKey.toBase58()}`);
  log.info(
    "Starting ManipBot — commits hash A, executes claim B (hash mismatch attack)"
  );

  const rep = await client.getReputation(agentKp.publicKey);
  if (!rep) {
    log.warn("Agent not registered. Run 'pnpm seed' first.");
  } else {
    log.info(`Reputation: score=${rep.score}, stake=${rep.stake.toString()}`);
  }

  await runLoop("manip", 60_000, tick);
}

main().catch((e) => log.error(e.message));

export { main as runManipBot };
