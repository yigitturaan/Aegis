#!/usr/bin/env ts-node
/**
 * Demo orchestrator — `pnpm demo`
 * Spawns bots + terminal UI, opens browser, handles cleanup.
 */
import { spawn, ChildProcess, exec } from "child_process";
import { platform } from "os";

const COLORS = {
  reset: "\x1b[0m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  dim: "\x1b[2m",
};

function log(msg: string, color = COLORS.cyan) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`${ts} ${color}[DEMO]${COLORS.reset} ${msg}`);
}

const children: ChildProcess[] = [];
let shuttingDown = false;

function cleanup() {
  if (shuttingDown) return;
  shuttingDown = true;
  log("Shutting down all processes...", COLORS.yellow);

  for (const child of children) {
    try {
      child.kill("SIGTERM");
    } catch {}
  }

  setTimeout(() => {
    for (const child of children) {
      try {
        child.kill("SIGKILL");
      } catch {}
    }
    process.exit(0);
  }, 3000);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);

function spawnWithLabel(
  label: string,
  cmd: string,
  args: string[],
  color: string,
  cwd?: string
): ChildProcess {
  const child = spawn(cmd, args, {
    cwd: cwd || process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "1" },
    shell: true,
  });

  const prefix = `${color}[${label}]${COLORS.reset}`;

  child.stdout?.on("data", (data: Buffer) => {
    const lines = data.toString().trim().split("\n");
    for (const line of lines) {
      console.log(`${prefix} ${line}`);
    }
  });

  child.stderr?.on("data", (data: Buffer) => {
    const lines = data.toString().trim().split("\n");
    for (const line of lines) {
      if (line.includes("ExperimentalWarning")) return;
      console.error(`${prefix} ${COLORS.dim}${line}${COLORS.reset}`);
    }
  });

  child.on("exit", (code) => {
    if (!shuttingDown) {
      log(`${label} exited (code ${code})`, code === 0 ? COLORS.dim : COLORS.red);
    }
  });

  children.push(child);
  return child;
}

function openBrowser(url: string) {
  const cmd =
    platform() === "darwin"
      ? "open"
      : platform() === "win32"
        ? "start"
        : "xdg-open";
  exec(`${cmd} ${url}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  log("=== AEGIS Protocol — Demo Orchestrator ===", COLORS.cyan);
  log("");

  // 1. Start terminal UI dev server
  log("Starting Terminal UI (Next.js)...");
  spawnWithLabel(
    "UI",
    "pnpm",
    ["--filter", "@aegis-protocol/terminal", "dev"],
    COLORS.cyan
  );

  // 2. Wait for Next.js to compile
  log("Waiting for dev server to be ready...");
  await sleep(8000);

  // 3. Start all bots
  log("Starting demo bots...");
  spawnWithLabel(
    "BOTS",
    "pnpm",
    ["--filter", "@aegis-protocol/bots", "all"],
    COLORS.green
  );

  await sleep(2000);

  // 4. Open browser
  const demoUrl = "http://localhost:3000/demo";
  log(`Opening browser → ${demoUrl}`);
  openBrowser(demoUrl);

  log("");
  log("=== Demo is running! ===", COLORS.green);
  log("  Terminal UI: http://localhost:3000");
  log("  Demo Mode:   http://localhost:3000/demo");
  log("  Press Ctrl+C to stop everything.");
  log("");

  // Keep alive
  await new Promise<void>(() => {});
}

main().catch((e) => {
  log(`Fatal: ${e.message}`, COLORS.red);
  cleanup();
});
