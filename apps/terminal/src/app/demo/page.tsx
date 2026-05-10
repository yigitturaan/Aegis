"use client";

import { Providers } from "../providers";
import { TopBar } from "../../components/layout/TopBar";
import { StatusBar } from "../../components/layout/StatusBar";
import { ProtocolStats } from "../../components/panels/ProtocolStats";
import { VerificationFeed } from "../../components/panels/VerificationFeed";
import { ReputationLeaderboard } from "../../components/reputation/ReputationLeaderboard";
import { EscrowStatusPanel } from "../../components/escrow/EscrowStatusPanel";
import { DemoController } from "../../components/demo/DemoController";
import { DemoOverlay } from "../../components/demo/DemoOverlay";
import { StepHighlight } from "../../components/demo/StepHighlight";

export default function DemoPage() {
  return (
    <Providers>
      <div className="relative flex flex-col h-screen">
        <TopBar />
        <ProtocolStats />

        {/* Demo overlays */}
        <DemoOverlay />
        <StepHighlight />

        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-px bg-border-subtle overflow-hidden">
          <div className="lg:col-span-7 bg-bg-base overflow-y-auto p-2">
            <VerificationFeed />
          </div>
          <div className="lg:col-span-5 bg-bg-base overflow-y-auto p-2">
            <ReputationLeaderboard />
          </div>
        </main>

        <div className="border-t border-border-subtle p-2 bg-bg-base max-h-[35vh] overflow-y-auto">
          <EscrowStatusPanel />
        </div>

        <StatusBar />

        {/* Demo controller panel */}
        <DemoController />
      </div>
    </Providers>
  );
}
