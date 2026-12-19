import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import { SUBSCRIPTION_STATUS } from "@utils/constants";

interface BillingDetailsCardProps {
  status: string;
  billingCycle: string;
  nextBillingDate: string | null;
  baseCost: string;
  extraSeatsCost: string;
  extraSeatsCount: number;
  totalMonthly: string;
  manualRecords?: {
    usedLabel: string;
    projectedOverage: string | null;
  };
  onSync: () => void;
  isSyncing?: boolean;
}

function getStatusBadge(status: string) {
  switch (status) {
    case SUBSCRIPTION_STATUS.ACTIVE:
      return { label: "Active", variant: "completed" };
    case SUBSCRIPTION_STATUS.PAST_DUE:
      return { label: "Past Due", variant: "warning" };
    case SUBSCRIPTION_STATUS.INACTIVE:
    case SUBSCRIPTION_STATUS.EXPIRED:
      return { label: "Inactive", variant: "danger" };
    case SUBSCRIPTION_STATUS.PENDING_PAYMENT:
      return { label: "Pending", variant: "pending" };
    default:
      return { label: status, variant: "default" };
  }
}

export function BillingDetailsCard({
  status,
  billingCycle,
  nextBillingDate,
  baseCost,
  extraSeatsCost,
  extraSeatsCount,
  totalMonthly,
  manualRecords,
  onSync,
  isSyncing = false,
}: BillingDetailsCardProps) {
  const badge = getStatusBadge(status);

  return (
    <div className="settings-card">
      <div className="settings-card__header">
        <div className="settings-card__icon settings-card__icon--success">
          <Icon name="bx-receipt" />
        </div>
        <div>
          <h3 className="settings-card__title">Billing Details</h3>
          <p className="settings-card__subtitle">Payment cycle & costs</p>
        </div>
      </div>
      <div className="settings-card__body">
        <div className="kv-row">
          <span className="label">Status</span>
          <span className={`status-badge ${badge.variant}`}>{badge.label}</span>
        </div>
        <div className="kv-row">
          <span className="label">Billing Cycle</span>
          <span className="value">{billingCycle}</span>
        </div>
        <div className="kv-row">
          <span className="label">Next Billing</span>
          <span className="value">{nextBillingDate || "--"}</span>
        </div>
        <div className="kv-row">
          <span className="label">Base Cost</span>
          <span className="value">{baseCost}</span>
        </div>
        {extraSeatsCount > 0 && (
          <div className="kv-row">
            <span className="label">Extra Seats ({extraSeatsCount})</span>
            <span className="value">{extraSeatsCost}</span>
          </div>
        )}
        <div className="kv-row">
          <span className="label">Total Monthly</span>
          <span className="value">{totalMonthly}</span>
        </div>
        {manualRecords && (
          <div className="kv-row">
            <span className="label">Manual Records</span>
            <span className="value">{manualRecords.usedLabel}</span>
          </div>
        )}
        {manualRecords?.projectedOverage && (
          <div className="kv-row">
            <span className="label">Projected Overage</span>
            <span className="value">{manualRecords.projectedOverage}</span>
          </div>
        )}
      </div>
      <div className="settings-card__footer">
        <Button
          className="btn btn-outline btn-sm"
          label="Refresh Billing"
          icon={<Icon name="bx-refresh" />}
          onClick={onSync}
          loading={isSyncing}
        />
      </div>
    </div>
  );
}
