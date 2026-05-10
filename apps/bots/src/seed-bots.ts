import "dotenv/config";
import {
  Connection,
  Keypair,
  PublicKey,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  createMint,
  mintTo,
  getOrCreateAssociatedTokenAccount,
} from "@solana/spl-token";
import { AegisClient } from "@aegis-protocol/sdk";
import { loadOrCreateKeypair, loadKeypairFromFile } from "./shared/keys";
import { createLogger } from "./shared/logger";
import { RPC_URL, WALLET_DIR } from "./shared/config";

const log = createLogger("seed");

const BOT_NAMES = ["honest-bot", "liar-bot", "yield-bot", "manip-bot"];
const STAKE_AMOUNT = 2_500_000_000n; // 2.5 SOL

async function main() {
  const connection = new Connection(RPC_URL, "confirmed");

  // Load admin/funder wallet
  const admin = loadKeypairFromFile(`${WALLET_DIR}/aegis-dev.json`);
  log.info(`Admin: ${admin.publicKey.toBase58()}`);

  const adminBalance = await connection.getBalance(admin.publicKey);
  log.info(`Admin balance: ${(adminBalance / LAMPORTS_PER_SOL).toFixed(2)} SOL`);

  if (adminBalance < LAMPORTS_PER_SOL * 2) {
    log.error("Admin needs at least 2 SOL. Fund the wallet first.");
    return;
  }

  // Create bot keypairs
  const bots = BOT_NAMES.map((name) => ({
    name,
    keypair: loadOrCreateKeypair(name),
  }));

  log.info("Bot pubkeys:");
  for (const bot of bots) {
    log.info(`  ${bot.name}: ${bot.keypair.publicKey.toBase58()}`);
  }

  // Airdrop SOL to each bot (3 SOL each: 2.5 for stake + 0.5 for fees)
  for (const bot of bots) {
    const balance = await connection.getBalance(bot.keypair.publicKey);
    const needed = 3 * LAMPORTS_PER_SOL - balance;
    if (needed > 0) {
      try {
        log.info(`Airdropping ${(needed / LAMPORTS_PER_SOL).toFixed(1)} SOL to ${bot.name}...`);
        const sig = await connection.requestAirdrop(
          bot.keypair.publicKey,
          needed
        );
        await connection.confirmTransaction(sig, "confirmed");
        log.success(`Airdrop to ${bot.name} complete`);
      } catch (err: any) {
        log.warn(
          `Airdrop failed for ${bot.name} (rate limit?). Transfer manually: ${bot.keypair.publicKey.toBase58()}`
        );
      }
    } else {
      log.info(`${bot.name} already has sufficient SOL`);
    }
  }

  // Register agents
  for (const bot of bots) {
    const client = new AegisClient({
      rpcUrl: RPC_URL,
      wallet: bot.keypair,
    });

    const rep = await client.getReputation(bot.keypair.publicKey);
    if (rep) {
      log.info(`${bot.name} already registered (score=${rep.score})`);
      continue;
    }

    try {
      const result = await client.registerAgent({
        stakeAmount: STAKE_AMOUNT,
      });
      log.success(`${bot.name} registered`, { tx: result.signature });
    } catch (err: any) {
      log.error(`Failed to register ${bot.name}: ${err.message}`);
    }
  }

  // Create demo USDC mint (for testing)
  log.info("Creating demo USDC mint...");
  try {
    const mint = await createMint(
      connection,
      admin,
      admin.publicKey,
      null,
      6
    );
    log.success(`Demo USDC mint: ${mint.toBase58()}`);

    // Create ATAs and mint tokens for demo user (admin acts as demo user)
    const adminAta = await getOrCreateAssociatedTokenAccount(
      connection,
      admin,
      mint,
      admin.publicKey
    );

    await mintTo(
      connection,
      admin,
      mint,
      adminAta.address,
      admin,
      10_000_000_000 // 10K USDC
    );
    log.success(`Minted 10K demo USDC to admin: ${adminAta.address.toBase58()}`);

    log.info("\n=== Save these to .env ===");
    log.info(`USDC_MINT=${mint.toBase58()}`);
    log.info(`DEMO_USER_TOKEN_ACCOUNT=${adminAta.address.toBase58()}`);
  } catch (err: any) {
    log.error(`Mint creation failed: ${err.message}`);
  }

  // Configure policies for each bot (admin as user)
  const adminClient = new AegisClient({
    rpcUrl: RPC_URL,
    wallet: admin,
  });

  for (const bot of bots) {
    try {
      await adminClient.configurePolicy({
        agent: bot.keypair.publicKey,
        dailySpendingLimit: 100_000_000_000n, // 100K USDC
        weeklySpendingLimit: 500_000_000_000n, // 500K USDC
        allowedPrograms: [
          new PublicKey("JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4"),
          new PublicKey("KLend2g3cP87ber41GqotpcYfyKzknZTMKjJQfcuWjq5"),
        ],
        maxSlippageBps: 0, // disabled for MVP
        maxDrawdownPct: 50,
        initialPortfolioValue: 100_000_000_000n,
      });
      log.success(`Policy configured for ${bot.name}`);
    } catch (err: any) {
      log.warn(`Policy config for ${bot.name}: ${err.message}`);
    }
  }

  log.info("\n=== Seed complete ===");
  log.info("Run bots with: pnpm --filter @aegis-protocol/bots honest");
}

main().catch(console.error);
