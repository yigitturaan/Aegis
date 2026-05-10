export function lamportsToSol(lamports: number | bigint): string {
  const sol = Number(lamports) / 1e9;
  return sol.toFixed(sol < 1 ? 4 : 2);
}

export function usdcToHuman(amount: number | bigint): string {
  const val = Number(amount) / 1e6;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
  return val.toFixed(2);
}

export function formatPubkey(pubkey: string): string {
  if (pubkey.length <= 8) return pubkey;
  return `${pubkey.slice(0, 4)}..${pubkey.slice(-4)}`;
}

export function timeAgo(timestamp: number): string {
  const seconds = Math.floor(Date.now() / 1000 - timestamp);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function priceWithDeviation(
  claimed: number,
  oracle: number
): { text: string; color: string } {
  const dev = Math.abs(((claimed - oracle) / oracle) * 100);
  const text = `$${claimed.toFixed(2)} (${dev.toFixed(2)}%)`;
  if (dev < 0.5) return { text, color: "text-accent-green" };
  if (dev < 1.0) return { text, color: "text-accent-amber" };
  return { text, color: "text-accent-red" };
}
