"use client";

import clsx from "clsx";

interface KeyValueProps {
  label: string;
  value: string | React.ReactNode;
  valueColor?: string;
}

export function KeyValue({
  label,
  value,
  valueColor = "text-text-primary",
}: KeyValueProps) {
  return (
    <div className="flex items-center text-xs gap-2">
      <span className="text-text-secondary whitespace-nowrap">{label}</span>
      <span className="text-border-subtle">|</span>
      <span className={clsx("truncate", valueColor)}>{value}</span>
    </div>
  );
}
