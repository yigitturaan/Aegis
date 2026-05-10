import "dotenv/config";
import { createLogger } from "./shared/logger";

const log = createLogger("seed");

async function main() {
  log.info("Starting all AEGIS demo bots...");

  const controller = new AbortController();

  process.on("SIGINT", () => {
    log.info("Shutting down all bots...");
    controller.abort();
  });
  process.on("SIGTERM", () => {
    log.info("Shutting down all bots...");
    controller.abort();
  });

  // Dynamic imports to avoid circular loading issues
  const [{ runHonestBot }, { runLiarBot }, { runYieldBot }, { runManipBot }] =
    await Promise.all([
      import("./honest-bot"),
      import("./liar-bot"),
      import("./yield-bot"),
      import("./manip-bot"),
    ]);

  log.info("All 4 bots launched. Press Ctrl+C to stop.");

  // They each run their own loop internally via runLoop()
  // The main process just waits
  await new Promise<void>((resolve) => {
    controller.signal.addEventListener("abort", () => resolve());
  });

  log.info("All bots stopped.");
}

main().catch(console.error);
