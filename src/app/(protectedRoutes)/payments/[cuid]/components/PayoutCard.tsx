import React from "react";
import { Button } from "@components/FormElements";
import { formatCurrency, formatDate } from "@utils/index";

interface PayoutCardProps {
  amount: number;
  totalCollected: number;
  platformFee: number;
  platformFeePercent: number;
  maintenanceReserve: number;
  date: string;
  status: "pending" | "ready" | "in_transit";
  currency?: string;
  onRequestPayout?: () => void;
}

export const PayoutCard: React.FC<PayoutCardProps> = ({
  amount,
  totalCollected,
  platformFee,
  platformFeePercent,
  maintenanceReserve,
  date,
  status,
  currency = "USD",
  onRequestPayout,
}) => {
  return (
    <div className="payout-card-dark">
      <div className="payout-card-dark__header">
        <h3 className="payout-card-dark__title">Available for Payout</h3>
        {status === "ready" && (
          <span className="payout-card-dark__badge">Ready</span>
        )}
      </div>

      <div className="payout-card-dark__amount">
        {formatCurrency(amount, currency)}
      </div>

      <div className="payout-card-dark__breakdown">
        <div className="payout-card-dark__row">
          <span>Total Collected</span>
          <span>{formatCurrency(totalCollected, currency)}</span>
        </div>
        <div className="payout-card-dark__row">
          <span>Platform Fees ({platformFeePercent}%)</span>
          <span>-{formatCurrency(platformFee, currency)}</span>
        </div>
        <div className="payout-card-dark__row">
          <span>Maintenance Reserve</span>
          <span>-{formatCurrency(maintenanceReserve, currency)}</span>
        </div>
      </div>

      <Button
        label="Request Payout"
        className="btn payout-card-dark__button"
        onClick={onRequestPayout}
        icon={<i className="bx bx-right-arrow-alt"></i>}
      />

      <div className="payout-card-dark__footer">
        <i className="bx bx-calendar"></i>
        <span>
          Next scheduled: {formatDate(date, { displayFormat: "shortMonth" })}
        </span>
      </div>
    </div>
  );
};
