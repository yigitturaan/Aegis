"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { PublicKey, GetProgramAccountsFilter } from "@solana/web3.js";
import { AEGIS_PROGRAM_ID } from "@aegis-protocol/sdk";
import { getAgentLabel } from "./agent-labels";

const PROGRAM_ID = new PublicKey(AEGIS_PROGRAM_ID);

const DISCRIMINATORS = {
  ReputationAccount: [19, 185, 177, 157, 34, 87, 67, 233],
  EscrowAccount: [36, 69, 48, 18, 128, 225, 125, 135],
  ProtocolState: [33, 51, 173, 134, 35, 140, 195, 248],
};

const ESCROW_STATUS_VARIANTS = [
  "Locked",
  "Committed",
  "Verified",
  "Executed",
  "Refunded",
  "Expired",
] as const;

export type EscrowStatusName = (typeof ESCROW_STATUS_VARIANTS)[number];

export interface ReputationRow {
  pubkey: string;
  agent: string;
  agentLabel: string;
  score: number;
  totalVerifications: number;
  passed: number;
  failed: number;
  totalVolume: number;
  stake: number;
  registeredAt: number;
  lastVerified: number;
  isBanned: boolean;
}

export interface EscrowRow {
  pubkey: string;
  intentId: string;
  owner: string;
  agent: string;
  agentLabel: string;
  tokenMint: string;
  amount: number;
  createdAt: number;
  expiry: number;
  status: EscrowStatusName;
  verified: boolean;
}

export interface ProtocolData {
  admin: string;
  treasury: string;
  totalVerifications: number;
  totalVolume: number;
  minStake: number;
  feeBps: number;
  paused: boolean;
}

function intentIdToHex(data: Uint8Array): string {
  return Array.from(data)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function parseReputationAccount(pubkey: string, data: Buffer): ReputationRow {
  let offset = 8;
  const agent = new PublicKey(data.subarray(offset, offset + 32)).toBase58();
  offset += 32;
  const score = data.readUInt16LE(offset);
  offset += 2;
  const totalVerifications = data.readUInt32LE(offset);
  offset += 4;
  const passed = data.readUInt32LE(offset);
  offset += 4;
  const failed = data.readUInt32LE(offset);
  offset += 4;
  const totalVolume = Number(data.readBigUInt64LE(offset)) / 1e6;
  offset += 8;
  const stake = Number(data.readBigUInt64LE(offset)) / 1e9;
  offset += 8;
  const registeredAt = Number(data.readBigInt64LE(offset));
  offset += 8;
  const lastVerified = Number(data.readBigInt64LE(offset));
  offset += 8;
  const isBanned = data[offset] === 1;

  return {
    pubkey,
    agent,
    agentLabel: getAgentLabel(agent),
    score,
    totalVerifications,
    passed,
    failed,
    totalVolume,
    stake,
    registeredAt,
    lastVerified,
    isBanned,
  };
}

function parseEscrowAccount(pubkey: string, data: Buffer): EscrowRow {
  let offset = 8;
  const intentId = intentIdToHex(data.subarray(offset, offset + 16));
  offset += 16;
  const _bump = data[offset];
  offset += 1;
  const owner = new PublicKey(data.subarray(offset, offset + 32)).toBase58();
  offset += 32;
  const agent = new PublicKey(data.subarray(offset, offset + 32)).toBase58();
  offset += 32;
  const tokenMint = new PublicKey(data.subarray(offset, offset + 32)).toBase58();
  offset += 32;
  const amount = Number(data.readBigUInt64LE(offset)) / 1e6;
  offset += 8;
  const createdAt = Number(data.readBigInt64LE(offset));
  offset += 8;
  const expiry = Number(data.readBigInt64LE(offset));
  offset += 8;
  const statusIdx = data[offset];
  offset += 1;
  // skip commit_hash[32]
  offset += 32;
  const verified = data[offset] === 1;

  return {
    pubkey,
    intentId,
    owner,
    agent,
    agentLabel: getAgentLabel(agent),
    tokenMint,
    amount,
    createdAt,
    expiry,
    status: ESCROW_STATUS_VARIANTS[statusIdx] ?? "Locked",
    verified,
  };
}

export function useReputationLeaderboard(intervalMs = 30_000) {
  const { connection } = useConnection();
  const [rows, setRows] = useState<ReputationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  const fetch = useCallback(async () => {
    try {
      const disc = Buffer.from(DISCRIMINATORS.ReputationAccount);
      const filters: GetProgramAccountsFilter[] = [
        { memcmp: { offset: 0, bytes: disc.toString("base64"), encoding: "base64" } },
      ];

      const accounts = await connection.getProgramAccounts(PROGRAM_ID, {
        filters,
      });

      if (!mountedRef.current) return;

      const parsed = accounts
        .map((a) => {
          try {
            return parseReputationAccount(
              a.pubkey.toBase58(),
              a.account.data as Buffer
            );
          } catch {
            return null;
          }
        })
        .filter((r): r is ReputationRow => r !== null)
        .sort((a, b) => b.score - a.score);

      setRows(parsed);
    } catch {
      // RPC failure — keep stale data
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [connection]);

  useEffect(() => {
    mountedRef.current = true;
    fetch();
    const id = setInterval(fetch, intervalMs);
    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
  }, [fetch, intervalMs]);

  return { rows, loading, refetch: fetch };
}

export function useActiveEscrows(intervalMs = 30_000) {
  const { connection } = useConnection();
  const [rows, setRows] = useState<EscrowRow[]>([]);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  const fetch = useCallback(async () => {
    try {
      const disc = Buffer.from(DISCRIMINATORS.EscrowAccount);
      const filters: GetProgramAccountsFilter[] = [
        { memcmp: { offset: 0, bytes: disc.toString("base64"), encoding: "base64" } },
      ];

      const accounts = await connection.getProgramAccounts(PROGRAM_ID, {
        filters,
      });

      if (!mountedRef.current) return;

      const now = Math.floor(Date.now() / 1000);
      const oneDayAgo = now - 86_400;

      const parsed = accounts
        .map((a) => {
          try {
            return parseEscrowAccount(
              a.pubkey.toBase58(),
              a.account.data as Buffer
            );
          } catch {
            return null;
          }
        })
        .filter((r): r is EscrowRow => r !== null)
        .filter((r) => {
          if (r.status === "Locked" || r.status === "Committed") return true;
          return r.createdAt >= oneDayAgo;
        })
        .sort((a, b) => b.createdAt - a.createdAt);

      setRows(parsed);
    } catch {
      // keep stale
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [connection]);

  useEffect(() => {
    mountedRef.current = true;
    fetch();
    const id = setInterval(fetch, intervalMs);
    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
  }, [fetch, intervalMs]);

  return { rows, loading, refetch: fetch };
}

export function useProtocolStats(intervalMs = 60_000) {
  const { connection } = useConnection();
  const [data, setData] = useState<ProtocolData | null>(null);
  const mountedRef = useRef(true);

  const fetch = useCallback(async () => {
    try {
      const disc = Buffer.from(DISCRIMINATORS.ProtocolState);
      const filters: GetProgramAccountsFilter[] = [
        { memcmp: { offset: 0, bytes: disc.toString("base64"), encoding: "base64" } },
      ];

      const accounts = await connection.getProgramAccounts(PROGRAM_ID, {
        filters,
      });

      if (!mountedRef.current || accounts.length === 0) return;

      const buf = accounts[0].account.data as Buffer;
      let offset = 8;
      const admin = new PublicKey(buf.subarray(offset, offset + 32)).toBase58();
      offset += 32;
      const treasury = new PublicKey(buf.subarray(offset, offset + 32)).toBase58();
      offset += 32;
      const totalVerifications = Number(buf.readBigUInt64LE(offset));
      offset += 8;
      const totalVolume = Number(buf.readBigUInt64LE(offset)) / 1e6;
      offset += 8;
      const minStake = Number(buf.readBigUInt64LE(offset)) / 1e9;
      offset += 8;
      const feeBps = buf.readUInt16LE(offset);
      offset += 2;
      const paused = buf[offset] === 1;

      setData({
        admin,
        treasury,
        totalVerifications,
        totalVolume,
        minStake,
        feeBps,
        paused,
      });
    } catch {
      // keep stale
    }
  }, [connection]);

  useEffect(() => {
    mountedRef.current = true;
    fetch();
    const id = setInterval(fetch, intervalMs);
    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
  }, [fetch, intervalMs]);

  return { data };
}
