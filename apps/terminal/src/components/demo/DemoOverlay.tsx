"use client";

import { useDemoStore, DEMO_STEPS } from "../../lib/demo-store";
import clsx from "clsx";

export function DemoOverlay() {
  const { currentStep, elapsedMs } = useDemoStore();
  const step = DEMO_STEPS[currentStep];

  if (!step || step.highlight !== "intro") return null;

  const fadeIn = elapsedMs > 500;
  const showSubtitle = elapsedMs > 2000;

  return (
    <div
      className={clsx(
        "absolute inset-0 z-40 flex flex-col items-center justify-center bg-bg-base/90 backdrop-blur-sm transition-opacity duration-1000",
        fadeIn ? "opacity-100" : "opacity-0"
      )}
    >
      <div className="text-center space-y-4 max-w-lg px-6">
        <h1 className="text-3xl font-bold text-accent-cyan tracking-[0.3em]">
          AEGIS PROTOCOL
        </h1>
        <p className="text-sm text-text-secondary tracking-wider">
          Pre-Execution Claim Verification for AI Agents
        </p>

        <div
          className={clsx(
            "transition-all duration-1000 mt-8",
            showSubtitle ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          )}
        >
          <div className="border border-accent-red/30 rounded-sm bg-accent-red/5 p-4">
            <p className="text-xs text-accent-red leading-relaxed">
              AI agents manage billions in DeFi — but nothing stops them from
              lying about prices, manipulating data, or executing unauthorized trades.
            </p>
          </div>

          <div className="mt-4 border border-accent-green/30 rounded-sm bg-accent-green/5 p-4">
            <p className="text-xs text-accent-green leading-relaxed">
              AEGIS verifies every claim against oracle data before execution,
              locks funds in escrow, and builds on-chain reputation scores.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
