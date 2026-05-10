import { formatPubkey } from "./format";

const KNOWN_AGENTS: Record<string, string> = {};

if (typeof window !== "undefined") {
  const envLabels = process.env.NEXT_PUBLIC_AGENT_LABELS;
  if (envLabels) {
    try {
      const parsed = JSON.parse(envLabels);
      Object.assign(KNOWN_AGENTS, parsed);
    } catch {}
  }
}

export function registerAgentLabel(pubkey: string, label: string) {
  KNOWN_AGENTS[pubkey] = label;
}

export function getAgentLabel(pubkey: string): string {
  return KNOWN_AGENTS[pubkey] || `Agent ${formatPubkey(pubkey)}`;
}

export function getAgentColor(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("honest")) return "text-accent-green";
  if (l.includes("liar")) return "text-accent-red";
  if (l.includes("yield")) return "text-accent-cyan";
  if (l.includes("manip")) return "text-accent-amber";
  return "text-accent-violet";
}
