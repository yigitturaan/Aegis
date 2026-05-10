"use client";

import clsx from "clsx";

interface MetricBadgeProps {
  label: string;
  value: string | number;
  color?: "green" | "red" | "amber" | "cyan" | "violet";
}

const colorMap = {
  green: "text-accent-green border-accent-green/30",
  red: "text-accent-red border-accent-red/30",
  amber: "text-accent-amber border-accent-amber/30",
  cyan: "text-accent-cyan border-accent-cyan/30",
  violet: "text-accent-violet border-accent-violet/30",
};

export function MetricBadge({
  label,
  value,
  color = "cyan",
}: MetricBadgeProps) {
  return (
    <div
      className={clsx(
        "inline-flex flex-col items-center px-3 py-1.5 border rounded-sm bg-bg-elevated",
        colorMap[color]
      )}
    >
      <span className="text-[10px] text-text-secondary uppercase">{label}</span>
      <span className="text-sm font-bold">{value}</span>
    </div>
  );
}
