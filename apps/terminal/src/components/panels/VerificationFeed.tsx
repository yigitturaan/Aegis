"use client";

import { Panel } from "../ui/Panel";
import { Pulse } from "../ui/Pulse";
import { FeedRow } from "../feed/FeedRow";
import { useFeedStore } from "../../lib/feed-store";
import { useFeedListener } from "../../lib/use-feed-listener";

export function VerificationFeed() {
  useFeedListener();

  const items = useFeedStore((s) => s.items);
  const stats = useFeedStore((s) => s.stats);

  return (
    <Panel title="Verification Feed" badge="LIVE" badgeColor="text-accent-green">
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3">
          <div className="flex items-center gap-2">
            <Pulse color="cyan" size="md" />
            <span className="text-text-secondary text-xs">
              Awaiting verifications...
            </span>
          </div>
          <p className="text-[10px] text-text-secondary text-center max-w-xs">
            Run a demo bot to see live verifications:
            <br />
            <code className="text-accent-cyan">
              pnpm --filter @aegis-protocol/bots honest
            </code>
          </p>
        </div>
      ) : (
        <div className="space-y-0">
          {items.map((item) => (
            <FeedRow key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Stats footer */}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-border-subtle text-[10px] text-text-secondary">
        <div className="flex items-center gap-4">
          <span>
            Total:{" "}
            <span className="text-text-primary">{stats.todayTotal}</span>
          </span>
          <span>
            Approved:{" "}
            <span className="text-accent-green">{stats.todaySuccess}</span>
          </span>
          <span>
            Blocked:{" "}
            <span className="text-accent-red">{stats.blockedAttacks}</span>
          </span>
        </div>
        <span>
          Protected:{" "}
          <span className="text-accent-cyan">
            ${stats.totalProtected.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </span>
        </span>
      </div>
    </Panel>
  );
}
