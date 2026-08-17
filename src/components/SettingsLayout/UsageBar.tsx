import React from "react";

interface UsageBarProps {
  label: string;
  used: number;
  limit: number;
  badge?: React.ReactNode;
}

function getVariant(used: number, limit: number) {
  const pct = limit > 0 ? (used / limit) * 100 : 0;
  if (pct >= 100) return "danger";
  if (pct >= 80) return "warning";
  return "success";
}

export function UsageBar({ label, used, limit, badge }: UsageBarProps) {
  const variant = getVariant(used, limit);
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;

  return (
    <div className="usage-bar">
      <div className="usage-bar__header">
        <span className="usage-bar__label">{label}</span>
        {badge}
      </div>
      <div className="usage-bar__track">
        <div
          className={`usage-bar__fill usage-bar__fill--${variant}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
