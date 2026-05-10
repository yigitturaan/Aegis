"use client";

import { Providers } from "./providers";
import { TopBar } from "../components/layout/TopBar";
import { StatusBar } from "../components/layout/StatusBar";
import { ProtocolStats } from "../components/panels/ProtocolStats";
import { VerificationFeed } from "../components/panels/VerificationFeed";
import { ReputationLeaderboard } from "../components/reputation/ReputationLeaderboard";
import { EscrowStatusPanel } from "../components/escrow/EscrowStatusPanel";

export default function Home() {
  return (
    <Providers>
      <div className="flex flex-col h-screen">
        <TopBar />
        <ProtocolStats />

        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-px bg-border-subtle overflow-hidden">
          {/* Left: Verification Feed (7/12) */}
          <div className="lg:col-span-7 bg-bg-base overflow-y-auto p-2">
            <VerificationFeed />
          </div>

          {/* Right: Reputation Leaderboard (5/12) */}
          <div className="lg:col-span-5 bg-bg-base overflow-y-auto p-2">
            <ReputationLeaderboard />
          </div>
        </main>

        {/* Bottom: Escrow Panel */}
        <div className="border-t border-border-subtle p-2 bg-bg-base max-h-[35vh] overflow-y-auto">
          <EscrowStatusPanel />
        </div>

        <StatusBar />
      </div>
    </Providers>
  );
}
