"use client";

import { create } from "zustand";

export interface FeedItem {
  id: string;
  agent: string;
  agentLabel: string;
  amount: number;
  tokenSymbol: string;
  claimedPrice: number;
  oraclePrice: number;
  deviationBps: number;
  reasoning: string;
  action: string;
  status: "pending" | "approved" | "rejected" | "expired";
  timestamp: number;
  hashMatched?: boolean;
  oracleMatched?: boolean;
  policyPassed?: boolean;
  failureCode?: number;
  amountOut?: number;
  fee?: number;
  reputationDelta?: number;
  newReputationScore?: number;
  txSignature?: string;
}

interface FeedStats {
  todayTotal: number;
  todaySuccess: number;
  totalProtected: number;
  blockedAttacks: number;
}

interface FeedStore {
  items: FeedItem[];
  stats: FeedStats;
  addItem: (item: FeedItem) => void;
  updateItem: (id: string, patch: Partial<FeedItem>) => void;
  setStats: (patch: Partial<FeedStats>) => void;
}

const MAX_ITEMS = 50;

export const useFeedStore = create<FeedStore>((set) => ({
  items: [],
  stats: {
    todayTotal: 0,
    todaySuccess: 0,
    totalProtected: 0,
    blockedAttacks: 0,
  },

  addItem: (item) =>
    set((state) => ({
      items: [item, ...state.items].slice(0, MAX_ITEMS),
    })),

  updateItem: (id, patch) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    })),

  setStats: (patch) =>
    set((state) => ({
      stats: { ...state.stats, ...patch },
    })),
}));
