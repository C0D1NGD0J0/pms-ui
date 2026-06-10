import React from "react";

export interface InfoGridItem {
  label: React.ReactNode;
  value: React.ReactNode;
  highlight?: boolean;
  fullWidth?: boolean;
}

interface InfoGridProps {
  items: InfoGridItem[];
  className?: string;
}

export function InfoGrid({ items, className }: InfoGridProps) {
  return (
    <div className={`info-grid ${className ?? ""}`}>
      {items.map((item, idx) => (
        <div
          key={idx}
          className={`info-row${item.fullWidth ? " info-row--full" : ""}`}
        >
          <div className="info-label">{item.label}</div>
          <div
            className={`info-value${item.highlight ? " highlight-value" : ""}`}
          >
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

interface InfoRowProps {
  label: React.ReactNode;
  value: React.ReactNode;
  highlight?: boolean;
}

export function InfoRow({ label, value, highlight }: InfoRowProps) {
  return (
    <div className="info-row">
      <div className="info-label">{label}</div>
      <div className={`info-value${highlight ? " highlight-value" : ""}`}>
        {value}
      </div>
    </div>
  );
}
