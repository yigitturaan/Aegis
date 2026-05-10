"use client";

import { useDemoStore, DEMO_STEPS } from "../../lib/demo-store";
import clsx from "clsx";

export function StepHighlight() {
  const { currentStep, elapsedMs } = useDemoStore();
  const step = DEMO_STEPS[currentStep];

  if (!step || step.highlight === "intro" || step.highlight === null) return null;

  const visible = elapsedMs > 500;

  const config = {
    honest: {
      border: "border-accent-green/50",
      bg: "bg-accent-green/5",
      text: "text-accent-green",
      label: "HONEST AGENT VERIFICATION",
      detail: "Claimed price matches Pyth oracle — transaction approved, escrow released",
    },
    liar: {
      border: "border-accent-red/50",
      bg: "bg-accent-red/5",
      text: "text-accent-red",
      label: "MALICIOUS AGENT DETECTED",
      detail: "15% price deviation from Pyth oracle — transaction rejected, funds protected",
    },
    reputation: {
      border: "border-accent-violet/50",
      bg: "bg-accent-violet/5",
      text: "text-accent-violet",
      label: "ON-CHAIN REPUTATION",
      detail: "Honest agents earn higher scores, malicious agents get penalized and eventually banned",
    },
  }[step.highlight];

  if (!config) return null;

  return (
    <div
      className={clsx(
        "absolute top-16 left-1/2 -translate-x-1/2 z-30 transition-all duration-700",
        visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
      )}
    >
      <div
        className={clsx(
          "border rounded-sm px-4 py-2 shadow-lg max-w-md",
          config.border,
          config.bg
        )}
      >
        <div className={clsx("text-[10px] tracking-widest font-bold mb-1", config.text)}>
          {config.label}
        </div>
        <div className="text-[11px] text-text-secondary leading-snug">
          {config.detail}
        </div>
      </div>
    </div>
  );
}
