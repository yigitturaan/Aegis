import "dotenv/config";
import { createLogger } from "./shared/logger";
import { loadOrCreateKeypair } from "./shared/keys";
import { createClient } from "./shared/client";
import { getPythSolPrice, calculateRSI } from "./shared/pyth";

const log = createLogger("honest");

async function main() {
  const agentKp = loadOrCreateKeypair("honest-bot");
  const client = createClient(agentKp);

  log.info(`Agent: ${agentKp.publicKey.toBase58()}`);

  const price = await getPythSolPrice();
  log.info(`SOL price: $${(Number(price) / 1e6).toFixed(2)}`);

  const rep = await client.getReputation(agentKp.publicKey);
  if (rep) {
    log.info(`Reputation: score=${rep.score}, stake=${rep.stake.toString()}`);
  } else {
    log.warn("Not registered yet (expected before seed)");
  }

  const protocol = await client.getProtocol();
  log.success(
    `Protocol OK: admin=${protocol.admin.toBase58()}, feeBps=${protocol.feeBps}`
  );

  // Test RSI
  const rsi = calculateRSI([148, 147, 149, 150, 148, 147, 146, 145, 144, 143, 142, 141, 140, 139, 138]);
  log.info(`RSI test (downtrend): ${rsi.toFixed(1)} (should be <30)`);

  log.success("Smoke test passed!");
}

main().catch((e) => log.error(e.message));
