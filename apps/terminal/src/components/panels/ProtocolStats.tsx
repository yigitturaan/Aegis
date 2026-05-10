"use client";

import { MetricBadge } from "../ui/MetricBadge";
import { useFeedStore } from "../../lib/feed-store";
import { useProtocolStats, useReputationLeaderboard } from "../../lib/queries";

export function ProtocolStats() {
  const feedStats = useFeedStore((s) => s.stats);
  const { data: protocol } = useProtocolStats(60_000);
  const { rows: agents } = useReputationLeaderboard(30_000);

  const totalVerifications =
    protocol?.totalVerifications ?? feedStats.todayTotal;
  const totalVolume = protocol?.totalVolume ?? feedStats.totalProtected;
  const agentCount = agents.length;
  const feeBps = protocol?.feeBps ?? 5;

  return (
    <div className="flex items-center gap-3 px-4 py-2 border-b border-border-subtle bg-bg-elevated overflow-x-auto">
      <MetricBadge
        label="Verifications"
        value={totalVerifications || "--"}
        color="cyan"
      />
      <MetricBadge
        label="Protected"
        value={
          totalVolume > 0
            ? `$${totalVolume.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
            : "--"
        }
        color="green"
      />
      <MetricBadge
        label="Agents"
        value={agentCount || "--"}
        color="violet"
      />
      <MetricBadge
        label="Blocked"
        value={feedStats.blockedAttacks || "--"}
        color="red"
      />
      <MetricBadge
        label="Fee"
        value={`${(feeBps / 100).toFixed(2)}%`}
        color="amber"
      />
    </div>
  );
}
