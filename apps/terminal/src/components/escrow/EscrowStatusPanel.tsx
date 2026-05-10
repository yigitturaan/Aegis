"use client";

import { Panel } from "../ui/Panel";
import { Pulse } from "../ui/Pulse";
import { MetricBadge } from "../ui/MetricBadge";
import { useActiveEscrows, EscrowRow } from "../../lib/queries";
import { formatPubkey, timeAgo } from "../../lib/format";
import { getAgentColor } from "../../lib/agent-labels";
import clsx from "clsx";

const STATUS_STYLE: Record<string, { text: string; bg: string }> = {
  Locked: { text: "text-accent-amber", bg: "bg-accent-amber/10" },
  Committed: { text: "text-accent-cyan", bg: "bg-accent-cyan/10" },
  Verified: { text: "text-accent-green", bg: "bg-accent-green/10" },
  Executed: { text: "text-accent-green", bg: "bg-accent-green/10" },
  Refunded: { text: "text-text-secondary", bg: "bg-bg-elevated" },
  Expired: { text: "text-text-secondary", bg: "bg-bg-elevated" },
};

function EscrowTableRow({ row }: { row: EscrowRow }) {
  const style = STATUS_STYLE[row.status] ?? STATUS_STYLE.Locked;
  const agentColor = getAgentColor(row.agentLabel);

  return (
    <tr className="border-b border-border-subtle/50 hover:bg-bg-elevated/50 transition-colors">
      <td className="py-1.5 px-2 text-[11px] text-accent-cyan font-mono">
        0x{row.intentId.slice(0, 8)}..{row.intentId.slice(-4)}
      </td>
      <td className="py-1.5 px-2">
        <span className={clsx("text-xs", agentColor)}>{row.agentLabel}</span>
      </td>
      <td className="py-1.5 px-2 text-right text-xs text-text-primary">
        {row.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}{" "}
        <span className="text-text-secondary">USDC</span>
      </td>
      <td className="py-1.5 px-2 text-right">
        <span
          className={clsx(
            "text-[10px] px-1.5 py-0.5 rounded",
            style.text,
            style.bg
          )}
        >
          {row.status}
        </span>
      </td>
      <td className="py-1.5 px-2 text-right text-[11px] text-text-secondary">
        {timeAgo(row.createdAt)}
      </td>
    </tr>
  );
}

export function EscrowStatusPanel() {
  const { rows, loading } = useActiveEscrows(30_000);

  const active = rows.filter(
    (r) => r.status === "Locked" || r.status === "Committed"
  );
  const totalLocked = active.reduce((sum, r) => sum + r.amount, 0);
  const executed24h = rows.filter((r) => r.status === "Executed").length;
  const refunded24h = rows.filter((r) => r.status === "Refunded").length;

  return (
    <Panel
      title="Escrow Status"
      badge={`${active.length} ACTIVE`}
      badgeColor={active.length > 0 ? "text-accent-amber" : "text-text-secondary"}
    >
      {/* Stats row */}
      <div className="flex items-center gap-3 mb-3 overflow-x-auto pb-1">
        <MetricBadge
          label="Active"
          value={active.length}
          color="amber"
        />
        <MetricBadge
          label="Locked"
          value={
            totalLocked > 0
              ? `$${totalLocked.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
              : "$0"
          }
          color="cyan"
        />
        <MetricBadge
          label="Executed 24h"
          value={executed24h}
          color="green"
        />
        <MetricBadge
          label="Refunded 24h"
          value={refunded24h}
          color="red"
        />
      </div>

      {rows.length === 0 ? (
        <div className="flex items-center justify-center min-h-[80px]">
          {loading ? (
            <div className="flex items-center gap-2">
              <Pulse color="cyan" size="md" />
              <span className="text-text-secondary text-xs">
                Loading escrows...
              </span>
            </div>
          ) : (
            <p className="text-text-secondary text-xs">
              No escrows found. Run{" "}
              <code className="text-accent-cyan">
                pnpm --filter @aegis-protocol/bots honest
              </code>{" "}
              to create one.
            </p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border-subtle text-[10px] text-text-secondary uppercase tracking-wider">
                <th className="py-1 px-2 font-normal">Intent</th>
                <th className="py-1 px-2 font-normal">Agent</th>
                <th className="py-1 px-2 text-right font-normal">Amount</th>
                <th className="py-1 px-2 text-right font-normal">Status</th>
                <th className="py-1 px-2 text-right font-normal">Age</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <EscrowTableRow key={row.pubkey} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
