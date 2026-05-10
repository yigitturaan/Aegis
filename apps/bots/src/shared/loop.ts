export async function runLoop(
  name: string,
  intervalMs: number,
  fn: (signal: AbortSignal) => Promise<void>,
  signal?: AbortSignal
): Promise<void> {
  const controller = new AbortController();

  if (signal) {
    signal.addEventListener("abort", () => controller.abort());
  }

  process.on("SIGINT", () => controller.abort());
  process.on("SIGTERM", () => controller.abort());

  while (!controller.signal.aborted) {
    try {
      await fn(controller.signal);
    } catch (err: any) {
      if (controller.signal.aborted) break;
      console.error(`[${name}] Error:`, err.message || err);
    }

    // Add jitter: ±10%
    const jitter = intervalMs * 0.1 * (Math.random() * 2 - 1);
    const wait = Math.max(1000, intervalMs + jitter);

    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, wait);
      controller.signal.addEventListener("abort", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
}
