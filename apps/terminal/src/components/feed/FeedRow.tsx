"use client";

import { FeedItem } from "../../lib/feed-store";
import { timeAgo, formatPubkey } from "../../lib/format";
import { failureCodeToDisplay, actionToDisplay } from "../../lib/failure-reasons";
import { getAgentColor } from "../../lib/agent-labels";
import { Pulse } from "../ui/Pulse";
import clsx from "clsx";

interface FeedRowProps {
  item: FeedItem;
}

const STATUS_CONFIG = {
  approved: { icon: "✅", label: "APPROVED", color: "border-accent-green/30", text: "text-accent-green" },
  rejected: { icon: "❌", label: "REJECTED", color: "border-accent-red/30", text: "text-accent-red" },
  pending: { icon: "⏳", label: "PENDING", color: "border-accent-amber/30", text: "text-accent-amber" },
  expired: { icon: "⏰", label: "EXPIRED", color: "border-border-subtle", text: "text-text-secondary" },
};

function CheckLine({ label, passed, detail }: { label: string; passed?: boolean; detail?: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="text-text-secondary">{passed == null ? " " : passed ? "│──" : "│──"}</span>
      <span className={passed ? "text-accent-green" : "text-accent-red"}>
        {passed ? "✓" : "✗"}
      </span>
      <span className="text-text-secondary">{label}:</span>
      <span className={clsx("truncate", passed ? "text-text-primary" : "text-accent-red")}>
        {detail || (passed ? "OK" : "FAIL")}
      </span>
    </div>
  );
}

export function FeedRow({ item }: FeedRowProps) {
  const config = STATUS_CONFIG[item.status];
  const agentColor = getAgentColor(item.agentLabel);
  const explorerBase = "https://explorer.solana.com";

  return (
    <div
      className={clsx(
        "border rounded-sm bg-bg-panel p-3 mb-2 transition-all duration-200",
        config.color
      )}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-xs">
          <Pulse
            color={
              item.status === "approved"
                ? "green"
                : item.status === "rejected"
                  ? "red"
                  : item.status === "pending"
                    ? "amber"
                    : "cyan"
            }
          />
          <span className="text-text-secondary">{timeAgo(item.timestamp)}</span>
          <span className={agentColor}>{item.agentLabel}</span>
          {item.action && (
            <span className="text-text-secondary text-[10px] bg-bg-elevated px-1.5 py-0.5 rounded">
              {typeof item.action === "number" ? actionToDisplay(item.action) : item.action}
            </span>
          )}
        </div>
        <div className="text-xs text-text-primary">
          {item.amount > 0 && (
            <span>
              {item.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}{" "}
              <span className="text-text-secondary">{item.tokenSymbol}</span>
            </span>
          )}
        </div>
      </div>

      {/* Reasoning */}
      {item.reasoning && (
        <div className="text-[11px] text-text-secondary mb-2 italic">
          &quot;{item.reasoning}&quot;
        </div>
      )}

      {/* Verification details */}
      {item.status !== "pending" && (
        <div className="space-y-0.5 mb-2 ml-1">
          <CheckLine
            label="Hash"
            passed={item.hashMatched}
            detail={
              item.hashMatched
                ? `${item.id.slice(0, 8)}... matched`
                : "MISMATCH"
            }
          />
          <CheckLine
            label="Oracle"
            passed={item.oracleMatched}
            detail={
              item.oraclePrice > 0
                ? `Claimed $${item.claimedPrice.toFixed(2)} / Actual $${item.oraclePrice.toFixed(2)} (${(item.deviationBps / 100).toFixed(2)}%)`
                : item.oracleMatched
                  ? "OK"
                  : "Price deviation too high"
            }
          />
          <CheckLine
            label="Policy"
            passed={item.policyPassed}
            detail={item.policyPassed ? "All policies passed" : "Policy denied"}
          />
        </div>
      )}

      {/* Result */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className={config.text}>
            {config.icon} {config.label}
          </span>
          {item.status === "rejected" && item.failureCode != null && (
            <span className="text-accent-red text-[10px]">
              {failureCodeToDisplay(
                item.failureCode,
                item.claimedPrice,
                item.oraclePrice,
                item.deviationBps
              )}
            </span>
          )}
          {item.status === "approved" && item.amountOut != null && (
            <span className="text-text-secondary text-[10px]">
              Output: {item.amountOut.toFixed(2)} {item.tokenSymbol}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {item.newReputationScore != null && item.reputationDelta != null && (
            <span
              className={clsx(
                "text-[10px]",
                item.reputationDelta >= 0 ? "text-accent-green" : "text-accent-red"
              )}
            >
              {item.newReputationScore}{" "}
              ({item.reputationDelta >= 0 ? "+" : ""}
              {item.reputationDelta})
            </span>
          )}
          {item.txSignature && (
            <a
              href={`${explorerBase}/tx/${item.txSignature}?cluster=devnet`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-accent-cyan hover:underline"
            >
              tx
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
