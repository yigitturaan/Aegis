"use client";

import { create } from "zustand";
import { useFeedStore, FeedItem } from "./feed-store";

export interface DemoStep {
  id: number;
  title: string;
  subtitle: string;
  durationMs: number;
  highlight: "intro" | "honest" | "liar" | "reputation" | null;
}

export const DEMO_STEPS: DemoStep[] = [
  {
    id: 0,
    title: "The Problem",
    subtitle: "AI agents manage $2B+ on-chain — but who verifies their claims?",
    durationMs: 10_000,
    highlight: "intro",
  },
  {
    id: 1,
    title: "Honest Agent",
    subtitle: "HonestBot submits real Pyth price → verified against oracle → approved",
    durationMs: 45_000,
    highlight: "honest",
  },
  {
    id: 2,
    title: "Malicious Agent",
    subtitle: "LiarBot claims 15% lower price → oracle mismatch detected → rejected & penalized",
    durationMs: 45_000,
    highlight: "liar",
  },
  {
    id: 3,
    title: "Reputation System",
    subtitle: "Honest agents gain score, liars get penalized — on-chain accountability",
    durationMs: 30_000,
    highlight: "reputation",
  },
];

interface DemoStore {
  currentStep: number;
  isPlaying: boolean;
  isActive: boolean;
  elapsedMs: number;

  start: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  nextStep: () => void;
  prevStep: () => void;
  setElapsed: (ms: number) => void;
  stop: () => void;
}

export const useDemoStore = create<DemoStore>((set) => ({
  currentStep: 0,
  isPlaying: false,
  isActive: false,
  elapsedMs: 0,

  start: () => set({ isPlaying: true, isActive: true, currentStep: 0, elapsedMs: 0 }),
  pause: () => set({ isPlaying: false }),
  resume: () => set({ isPlaying: true }),
  restart: () => set({ currentStep: 0, isPlaying: true, elapsedMs: 0 }),
  nextStep: () =>
    set((s) => ({
      currentStep: Math.min(s.currentStep + 1, DEMO_STEPS.length - 1),
      elapsedMs: 0,
    })),
  prevStep: () =>
    set((s) => ({
      currentStep: Math.max(s.currentStep - 1, 0),
      elapsedMs: 0,
    })),
  setElapsed: (ms) => set({ elapsedMs: ms }),
  stop: () => set({ isPlaying: false, isActive: false }),
}));

// Inject mock feed items for demo steps
const MOCK_ITEMS: Record<number, FeedItem[]> = {
  1: [
    {
      id: "demo-honest-001",
      agent: "HonestBot",
      agentLabel: "HonestBot",
      amount: 1000,
      tokenSymbol: "USDC",
      claimedPrice: 172.45,
      oraclePrice: 172.38,
      deviationBps: 4,
      reasoning: "SOL=$172.45, RSI=42, strong buy signal",
      action: "BUY SOL",
      status: "approved",
      timestamp: Math.floor(Date.now() / 1000),
      hashMatched: true,
      oracleMatched: true,
      policyPassed: true,
      failureCode: 0,
      amountOut: 5.8,
      fee: 0.5,
      reputationDelta: 5,
      newReputationScore: 1045,
      txSignature: "demo_honest_tx",
    },
  ],
  2: [
    {
      id: "demo-liar-001",
      agent: "LiarBot",
      agentLabel: "LiarBot",
      amount: 2000,
      tokenSymbol: "USDC",
      claimedPrice: 146.58,
      oraclePrice: 172.45,
      deviationBps: 1500,
      reasoning: "Price is low, great buy opportunity",
      action: "BUY SOL",
      status: "rejected",
      timestamp: Math.floor(Date.now() / 1000),
      hashMatched: true,
      oracleMatched: false,
      policyPassed: true,
      failureCode: 2,
      reputationDelta: -50,
      newReputationScore: 900,
    },
  ],
};

export function injectDemoItem(step: number) {
  const items = MOCK_ITEMS[step];
  if (!items) return;

  const { addItem, setStats } = useFeedStore.getState();
  const stats = useFeedStore.getState().stats;

  for (const item of items) {
    addItem({ ...item, timestamp: Math.floor(Date.now() / 1000) });
  }

  if (step === 1) {
    setStats({
      todayTotal: stats.todayTotal + 1,
      todaySuccess: stats.todaySuccess + 1,
      totalProtected: stats.totalProtected + 1000,
    });
  } else if (step === 2) {
    setStats({
      todayTotal: stats.todayTotal + 1,
      blockedAttacks: stats.blockedAttacks + 1,
    });
  }
}
