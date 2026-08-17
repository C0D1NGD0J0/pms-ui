import React from "react";

interface KvRowProps {
  label: string;
  value: React.ReactNode;
}

export function KvRow({ label, value }: KvRowProps) {
  return (
    <div className="kv-row">
      <span className="label">{label}</span>
      <span className="value">{value}</span>
    </div>
  );
}
