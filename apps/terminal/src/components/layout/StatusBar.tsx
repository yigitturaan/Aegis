"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useEffect, useState } from "react";
import { Pulse } from "../ui/Pulse";
import { formatPubkey } from "../../lib/format";

export function StatusBar() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const [latency, setLatency] = useState<number>(0);
  const [blockTime, setBlockTime] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    const measure = async () => {
      const start = performance.now();
      try {
        const slot = await connection.getSlot();
        const elapsed = Math.round(performance.now() - start);
        if (!cancelled) {
          setLatency(elapsed);
          const bt = await connection.getBlockTime(slot);
          if (bt && !cancelled) setBlockTime(bt);
        }
      } catch {}
    };
    measure();
    const interval = setInterval(measure, 15000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [connection]);

  return (
    <footer className="flex items-center justify-between px-4 py-1 border-t border-border-subtle bg-bg-panel text-[10px] text-text-secondary">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <Pulse color={latency < 500 ? "green" : latency < 1000 ? "amber" : "red"} />
          <span>{latency > 0 ? `${latency}ms` : "..."}</span>
        </div>
        <span className="text-border-subtle">|</span>
        <span>
          {blockTime > 0
            ? new Date(blockTime * 1000).toLocaleTimeString()
            : "..."}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {connected && publicKey ? (
          <>
            <Pulse color="green" />
            <span>{formatPubkey(publicKey.toBase58())}</span>
          </>
        ) : (
          <>
            <Pulse color="amber" />
            <span>not connected</span>
          </>
        )}
      </div>
    </footer>
  );
}
