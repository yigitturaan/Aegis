"use client";

import { useEffect, useRef } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { PublicKey, Connection } from "@solana/web3.js";
import { useFeedStore, FeedItem } from "./feed-store";
import { getAgentLabel } from "./agent-labels";
import { AEGIS_PROGRAM_ID } from "@aegis-protocol/sdk";

const PROGRAM_ID = new PublicKey(AEGIS_PROGRAM_ID);

// Event discriminators from the IDL
const DISCRIMINATORS: Record<string, number[]> = {
  VerificationApproved: [125, 127, 234, 11, 112, 106, 96, 90],
  VerificationRejected: [92, 213, 161, 9, 172, 75, 178, 23],
  EscrowLocked: [128, 116, 18, 115, 200, 133, 30, 120],
};

function intentIdToHex(data: number[] | Uint8Array): string {
  return Array.from(data)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function parseApprovedEvent(data: Buffer): Partial<FeedItem> | null {
  try {
    let offset = 8; // skip discriminator
    const intentId = intentIdToHex(data.subarray(offset, offset + 16));
    offset += 16;
    const agent = new PublicKey(data.subarray(offset, offset + 32)).toBase58();
    offset += 32;
    const oraclePrice = Number(data.readBigUInt64LE(offset)) / 1e6;
    offset += 8;
    const claimedPrice = Number(data.readBigUInt64LE(offset)) / 1e6;
    offset += 8;
    const deviationBps = data.readUInt16LE(offset);
    offset += 2;
    const amountOut = Number(data.readBigUInt64LE(offset)) / 1e6;
    offset += 8;
    const fee = Number(data.readBigUInt64LE(offset)) / 1e6;

    return {
      id: intentId,
      agent,
      agentLabel: getAgentLabel(agent),
      oraclePrice,
      claimedPrice,
      deviationBps,
      amountOut,
      fee,
      status: "approved",
      hashMatched: true,
      oracleMatched: true,
      policyPassed: true,
      failureCode: 0,
    };
  } catch {
    return null;
  }
}

function parseRejectedEvent(data: Buffer): Partial<FeedItem> | null {
  try {
    let offset = 8;
    const intentId = intentIdToHex(data.subarray(offset, offset + 16));
    offset += 16;
    const agent = new PublicKey(data.subarray(offset, offset + 32)).toBase58();
    offset += 32;
    const failureCode = data[offset];
    offset += 1;
    const hashMatched = data[offset] === 1;
    offset += 1;
    const oracleMatched = data[offset] === 1;
    offset += 1;
    const policyPassed = data[offset] === 1;

    return {
      id: intentId,
      agent,
      agentLabel: getAgentLabel(agent),
      status: "rejected",
      hashMatched,
      oracleMatched,
      policyPassed,
      failureCode,
    };
  } catch {
    return null;
  }
}

function parseLockedEvent(data: Buffer): Partial<FeedItem> | null {
  try {
    let offset = 8;
    const intentId = intentIdToHex(data.subarray(offset, offset + 16));
    offset += 16;
    // owner (32), skip
    offset += 32;
    const agent = new PublicKey(data.subarray(offset, offset + 32)).toBase58();
    offset += 32;
    // token_mint (32), skip
    offset += 32;
    const amount = Number(data.readBigUInt64LE(offset)) / 1e6;

    return {
      id: intentId,
      agent,
      agentLabel: getAgentLabel(agent),
      amount,
      status: "pending",
    };
  } catch {
    return null;
  }
}

export function useFeedListener() {
  const { connection } = useConnection();
  const addItem = useFeedStore((s) => s.addItem);
  const updateItem = useFeedStore((s) => s.updateItem);
  const setStats = useFeedStore((s) => s.setStats);
  const statsRef = useRef(useFeedStore.getState().stats);

  useEffect(() => {
    return useFeedStore.subscribe((state) => {
      statsRef.current = state.stats;
    });
  }, []);

  useEffect(() => {
    const subId = connection.onLogs(PROGRAM_ID, (logInfo) => {
      if (logInfo.err) return;

      const logs = logInfo.logs;
      const now = Math.floor(Date.now() / 1000);

      for (const log of logs) {
        if (!log.startsWith("Program data: ")) continue;

        const b64 = log.slice("Program data: ".length);
        let data: Buffer;
        try {
          data = Buffer.from(b64, "base64");
        } catch {
          continue;
        }

        if (data.length < 8) continue;
        const disc = Array.from(data.subarray(0, 8));

        if (arrEq(disc, DISCRIMINATORS.VerificationApproved)) {
          const parsed = parseApprovedEvent(data);
          if (!parsed) continue;

          const existing = useFeedStore
            .getState()
            .items.find((i) => i.id === parsed.id);
          if (existing) {
            updateItem(parsed.id!, parsed);
          } else {
            addItem({
              id: parsed.id!,
              agent: parsed.agent!,
              agentLabel: parsed.agentLabel!,
              amount: parsed.amountOut || 0,
              tokenSymbol: "USDC",
              claimedPrice: parsed.claimedPrice || 0,
              oraclePrice: parsed.oraclePrice || 0,
              deviationBps: parsed.deviationBps || 0,
              reasoning: "",
              action: "BUY SOL",
              status: "approved",
              timestamp: now,
              hashMatched: true,
              oracleMatched: true,
              policyPassed: true,
              failureCode: 0,
              amountOut: parsed.amountOut,
              fee: parsed.fee,
              txSignature: logInfo.signature,
            });
          }

          const s = statsRef.current;
          setStats({
            todayTotal: s.todayTotal + 1,
            todaySuccess: s.todaySuccess + 1,
            totalProtected: s.totalProtected + (parsed.amountOut || 0),
          });
        } else if (arrEq(disc, DISCRIMINATORS.VerificationRejected)) {
          const parsed = parseRejectedEvent(data);
          if (!parsed) continue;

          const existing = useFeedStore
            .getState()
            .items.find((i) => i.id === parsed.id);
          if (existing) {
            updateItem(parsed.id!, parsed);
          } else {
            addItem({
              id: parsed.id!,
              agent: parsed.agent!,
              agentLabel: parsed.agentLabel!,
              amount: 0,
              tokenSymbol: "USDC",
              claimedPrice: 0,
              oraclePrice: 0,
              deviationBps: 0,
              reasoning: "",
              action: "",
              status: "rejected",
              timestamp: now,
              hashMatched: parsed.hashMatched,
              oracleMatched: parsed.oracleMatched,
              policyPassed: parsed.policyPassed,
              failureCode: parsed.failureCode,
              txSignature: logInfo.signature,
            });
          }

          const s = statsRef.current;
          setStats({
            todayTotal: s.todayTotal + 1,
            blockedAttacks: s.blockedAttacks + 1,
          });
        } else if (arrEq(disc, DISCRIMINATORS.EscrowLocked)) {
          const parsed = parseLockedEvent(data);
          if (!parsed) continue;

          addItem({
            id: parsed.id!,
            agent: parsed.agent!,
            agentLabel: parsed.agentLabel!,
            amount: parsed.amount || 0,
            tokenSymbol: "USDC",
            claimedPrice: 0,
            oraclePrice: 0,
            deviationBps: 0,
            reasoning: "",
            action: "",
            status: "pending",
            timestamp: now,
          });
        }
      }
    }, "confirmed");

    return () => {
      connection.removeOnLogsListener(subId);
    };
  }, [connection, addItem, updateItem, setStats]);
}

function arrEq(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
