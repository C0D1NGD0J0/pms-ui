import React from "react";
import { Icon } from "@components/Icon";

interface ClosureStatusData {
  isClosed: boolean;
  closedAt: string | null;
  closureReason: string | null;
  leases: {
    total: number;
    terminated: number;
    completed: number;
    active: number;
  };
  staff: { total: number; disconnected: number };
  vendors: { total: number; disconnected: number };
}

interface ClosureStatusSectionProps {
  data: ClosureStatusData;
}

function ProgressItem({
  label,
  done,
  total,
}: {
  label: string;
  done: number;
  total: number;
}) {
  const isComplete = done >= total && total > 0;

  return (
    <div
      className="kv-row"
      style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
    >
      <Icon
        name={isComplete ? "bx-check-circle" : "bx-loader-alt"}
        color={isComplete ? "var(--success-color)" : "var(--warning-color)"}
        size="1.25rem"
      />
      <span className="label" style={{ flex: 1 }}>
        {label}
      </span>
      <span className="value">
        {done}/{total}
      </span>
    </div>
  );
}

export function ClosureStatusSection({ data }: ClosureStatusSectionProps) {
  if (!data.isClosed) return null;

  const closedDate = data.closedAt
    ? new Date(data.closedAt).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Unknown";

  return (
    <div className="status-banner status-banner--danger">
      <Icon name="bx-block" className="icon" size="1.5rem" />
      <div className="status-banner__content" style={{ width: "100%" }}>
        <div className="status-banner__title">Account Closed</div>
        <div className="status-banner__desc" style={{ marginBottom: "1rem" }}>
          This account was closed on {closedDate}.
          {data.closureReason && ` Reason: ${data.closureReason}`}
        </div>

        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}
        >
          <ProgressItem
            label="Leases terminated"
            done={data.leases.terminated + data.leases.completed}
            total={data.leases.total}
          />
          <ProgressItem
            label="Staff set to read-only"
            done={data.staff.disconnected}
            total={data.staff.total}
          />
          <ProgressItem
            label="Vendors disconnected"
            done={data.vendors.disconnected}
            total={data.vendors.total}
          />
        </div>

        <p
          style={{
            marginTop: "1rem",
            fontSize: "0.85rem",
            color: "var(--text-muted)",
          }}
        >
          Contact support to reactivate your account.
        </p>
      </div>
    </div>
  );
}
