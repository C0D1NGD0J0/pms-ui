import React from "react";
import { Button } from "@components/FormElements";

interface DangerZoneProps {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function DangerZone({
  title,
  description,
  actionLabel,
  onAction,
  disabled = false,
  loading = false,
}: DangerZoneProps) {
  return (
    <div className="danger-zone">
      <div className="danger-zone__text">
        <h4>{title}</h4>
        <p>{description}</p>
      </div>
      <Button
        className="btn btn-danger btn-sm"
        label={loading ? "Processing..." : actionLabel}
        onClick={onAction}
        disabled={disabled || loading}
      />
    </div>
  );
}
