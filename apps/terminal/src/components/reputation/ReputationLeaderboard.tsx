"use client";

import { Panel } from "../ui/Panel";
import { Pulse } from "../ui/Pulse";
import { useReputationLeaderboard, ReputationRow } from "../../lib/queries";
import { getAgentColor } from "../../lib/agent-labels";
import { formatPubkey, timeAgo } from "../../lib/format";
import clsx from "clsx";

function scoreBadge(score: number, isBanned: boolean) {
  if (isBanned) return { icon: "██", color: "text-accent-red" };
  if (score >= 1500) return { icon: "◆", color: "text-accent-violet" };
  if (score >= 1100) return { icon: "◆", color: "text-accent-green" };
  if (score >= 900) return { icon: "◇", color: "text-accent-amber" };
  return { icon: "□", color: "text-accent-red" };
}

function formatVolume(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function successRate(row: ReputationRow): string {
  if (row.totalVerifications === 0) return "—";
  return `${((row.passed / row.totalVerifications) * 100).toFixed(1)}%`;
}

function AgentRow({ row, rank }: { row: ReputationRow; rank: number }) {
  const badge = scoreBadge(row.score, row.isBanned);
  const agentColor = getAgentColor(row.agentLabel);

  return (
    <tr
      className={clsx(
        "border-b border-border-subtle/50 hover:bg-bg-elevated/50 transition-colors",
        row.isBanned && "opacity-60"
      )}
    >
      <td className="py-1.5 px-2 text-text-secondary text-[11px] w-8">
        {row.isBanned ? "—" : `#${rank}`}
      </td>
      <td className="py-1.5 px-2">
        <div className="flex items-center gap-1.5">
          <span className={clsx("text-[11px]", badge.color)}>{badge.icon}</span>
          <span className={clsx("text-xs", agentColor)}>{row.agentLabel}</span>
        </div>
        <span className="text-[9px] text-text-secondary ml-5">
          {formatPubkey(row.agent)}
        </span>
      </td>
      <td className="py-1.5 px-2 text-right">
        <span
          className={clsx(
            "text-xs font-bold",
            row.isBanned ? "text-accent-red" : "text-text-primary"
          )}
        >
          {row.score}
        </span>
      </td>
      <td className="py-1.5 px-2 text-right text-[11px] text-text-secondary">
        {row.totalVerifications}
      </td>
      <td className="py-1.5 px-2 text-right">
        <span
          className={clsx(
            "text-[11px]",
            row.totalVerifications === 0
              ? "text-text-secondary"
              : row.passed / row.totalVerifications >= 0.9
                ? "text-accent-green"
                : row.passed / row.totalVerifications >= 0.5
                  ? "text-accent-amber"
                  : "text-accent-red"
          )}
        >
          {successRate(row)}
        </span>
      </td>
      <td className="py-1.5 px-2 text-right text-[11px] text-text-secondary">
        {formatVolume(row.totalVolume)}
      </td>
    </tr>
  );
}

export function ReputationLeaderboard() {
  const { rows, loading } = useReputationLeaderboard(30_000);

  const activeCount = rows.filter((r) => !r.isBanned).length;
  const bannedCount = rows.filter((r) => r.isBanned).length;

  return (
    <Panel
      title="Agent Reputation"
      badge={rows.length > 0 ? `${rows.length} AGENTS` : "LEADERBOARD"}
      badgeColor="text-accent-violet"
    >
      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[200px] gap-3">
          {loading ? (
            <div className="flex items-center gap-2">
              <Pulse color="cyan" size="md" />
              <span className="text-text-secondary text-xs">
                Loading agents...
              </span>
            </div>
          ) : (
            <div className="text-text-secondary text-xs text-center">
              <p>No agents registered yet.</p>
              <p className="text-[10px] mt-2">
                Seed bots with:{" "}
                <code className="text-accent-violet">
                  pnpm --filter @aegis-protocol/bots seed
                </code>
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border-subtle text-[10px] text-text-secondary uppercase tracking-wider">
                  <th className="py-1 px-2 font-normal">#</th>
                  <th className="py-1 px-2 font-normal">Agent</th>
                  <th className="py-1 px-2 text-right font-normal">Score</th>
                  <th className="py-1 px-2 text-right font-normal">Checks</th>
                  <th className="py-1 px-2 text-right font-normal">Rate</th>
                  <th className="py-1 px-2 text-right font-normal">Volume</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <AgentRow
                    key={row.pubkey}
                    row={row}
                    rank={row.isBanned ? 0 : i + 1}
                  />
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-2 pt-2 border-t border-border-subtle text-[10px] text-text-secondary">
            <span>
              Active: <span className="text-accent-green">{activeCount}</span>
              {bannedCount > 0 && (
                <>
                  {" · "}Banned:{" "}
                  <span className="text-accent-red">{bannedCount}</span>
                </>
              )}
            </span>
            <span className="text-text-secondary">↻ 30s</span>
          </div>
        </>
      )}
    </Panel>
  );
}
