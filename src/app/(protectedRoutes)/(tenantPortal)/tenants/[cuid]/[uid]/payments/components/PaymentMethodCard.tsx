"use client";

import React from "react";
import { Tooltip } from "antd";
import { Button } from "@components/FormElements";

interface PaymentMethodData {
  hasPaymentMethod: boolean;
  bankName?: string;
  last4?: string;
  accountType?: string;
  type?: string;
}

interface PaymentMethodCardProps {
  paymentMethod: PaymentMethodData | null;
  isLoading: boolean;
  onUpdate: () => void;
  onRemove: () => void;
  isUpdating: boolean;
  onlinePaymentsEnabled: boolean;
}

function formatPaymentMethodLabel(pm: PaymentMethodData): string {
  const parts: string[] = [];

  if (pm.bankName) {
    parts.push(pm.bankName.charAt(0).toUpperCase() + pm.bankName.slice(1));
  } else if (pm.type) {
    const typeLabel = pm.type
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    parts.push(typeLabel);
  } else {
    parts.push("Bank account");
  }

  if (pm.last4) {
    parts.push(`···· ${pm.last4}`);
  }

  if (pm.accountType) {
    parts.push(`(${pm.accountType})`);
  }

  return parts.join(" ");
}

export function PaymentMethodCard({
  paymentMethod,
  isLoading,
  onUpdate,
  onRemove,
  isUpdating,
  onlinePaymentsEnabled,
}: PaymentMethodCardProps) {
  if (!onlinePaymentsEnabled) return null;

  return (
    <div className="tenant-payment-method-card">
      <div className="tenant-payment-method-card__header">
        <div className="tenant-payment-method-card__title-row">
          <i className="bx bx-bank tenant-payment-method-card__icon" />
          <span className="tenant-payment-method-card__title">
            Payment Method
          </span>
        </div>

        {!isLoading && (
          <div className="tenant-payment-method-card__actions">
            <Button
              label={isUpdating ? "Redirecting..." : "Update"}
              className="btn btn-secondary btn-sm"
              type="button"
              onClick={onUpdate}
              loading={isUpdating}
              disabled={isUpdating}
            />
            <Tooltip title="You must keep at least one payment method on file">
              <span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onRemove}
                  disabled
                  aria-disabled="true"
                >
                  Remove
                </button>
              </span>
            </Tooltip>
          </div>
        )}
      </div>

      <div className="tenant-payment-method-card__body">
        {isLoading ? (
          <span className="tenant-payment-method-card__loading">
            Loading payment method...
          </span>
        ) : paymentMethod?.hasPaymentMethod ? (
          <div className="tenant-payment-method-card__method">
            <i className="bx bx-check-circle tenant-payment-method-card__status-icon tenant-payment-method-card__status-icon--ok" />
            <span className="tenant-payment-method-card__method-label">
              {formatPaymentMethodLabel(paymentMethod)}
            </span>
            <span className="tenant-payment-method-card__badge">On file</span>
          </div>
        ) : (
          <div className="tenant-payment-method-card__method">
            <i className="bx bx-error-circle tenant-payment-method-card__status-icon tenant-payment-method-card__status-icon--missing" />
            <span className="tenant-payment-method-card__method-label">
              No payment method on file
            </span>
            <Button
              label="Add Bank Account"
              className="btn btn-primary btn-sm"
              type="button"
              onClick={onUpdate}
              loading={isUpdating}
              disabled={isUpdating}
            />
          </div>
        )}
      </div>
    </div>
  );
}
