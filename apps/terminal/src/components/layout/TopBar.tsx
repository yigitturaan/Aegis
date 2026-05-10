"use client";

import dynamic from "next/dynamic";
import { useConnection } from "@solana/wallet-adapter-react";
import { useEffect, useState } from "react";
import { Pulse } from "../ui/Pulse";

const WalletMultiButton = dynamic(
  () =>
    import("@solana/wallet-adapter-react-ui").then(
      (mod) => mod.WalletMultiButton
    ),
  { ssr: false }
);

export function TopBar() {
  const { connection } = useConnection();
  const [slot, setSlot] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    const fetchSlot = async () => {
      try {
        const s = await connection.getSlot();
        if (!cancelled) setSlot(s);
      } catch {}
    };
    fetchSlot();
    const interval = setInterval(fetchSlot, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [connection]);

  return (
    <header className="flex items-center justify-between px-4 py-2 border-b border-border-subtle bg-bg-panel">
      <div className="flex items-center gap-3">
        <span className="text-accent-cyan font-bold text-sm tracking-widest">
          AEGIS
        </span>
        <span className="text-text-secondary text-xs">TERMINAL</span>
      </div>

      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <Pulse color="green" />
        <span>Devnet</span>
        <span className="text-border-subtle">|</span>
        <span>Slot #{slot.toLocaleString()}</span>
      </div>

      <WalletMultiButton />
    </header>
  );
}
