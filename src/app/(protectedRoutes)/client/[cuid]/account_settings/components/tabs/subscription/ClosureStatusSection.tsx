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
    <div className="kv-row closure-status__progress-item">
      <Icon
        name={isComplete ? "bx-check-circle" : "bx-loader-alt"}
        color={isComplete ? "var(--success-color)" : "var(--warning-color)"}
        size="1.25rem"
      />
      <span className="label closure-status__progress-label">{label}</span>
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
      <div className="status-banner__content closure-status__content">
        <div className="status-banner__title">Account Closed</div>
        <div className="status-banner__desc closure-status__desc">
          This account was closed on {closedDate}.
          {data.closureReason && ` Reason: ${data.closureReason}`}
        </div>

        <div className="closure-status__progress-list">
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

        <p className="closure-status__footer-note">
          Contact support to reactivate your account.
        </p>
      </div>
    </div>
  );
}
