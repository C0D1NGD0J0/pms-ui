"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { Tooltip, Button } from "@components/FormElements";

interface CardInfo {
  hasCard: boolean;
  paymentMethodId?: string;
  brand?: string;
  last4?: string;
}

interface PaymentMethodData {
  hasPaymentMethod: boolean;
  bankName?: string;
  last4?: string;
  accountType?: string;
  type?: string;
  card?: CardInfo;
}

interface PaymentMethodCardProps {
  paymentMethod: PaymentMethodData | null;
  isLoading: boolean;
  onUpdate: () => void;
  onAddCard: () => void;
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

function formatCardLabel(card: CardInfo): string {
  const parts: string[] = [];
  if (card.brand) {
    parts.push(card.brand.charAt(0).toUpperCase() + card.brand.slice(1));
  } else {
    parts.push("Card");
  }
  if (card.last4) {
    parts.push(`···· ${card.last4}`);
  }
  return parts.join(" ");
}

export function PaymentMethodCard({
  paymentMethod,
  isLoading,
  onUpdate,
  onAddCard,
  onRemove,
  isUpdating,
  onlinePaymentsEnabled,
}: PaymentMethodCardProps) {
  if (!onlinePaymentsEnabled) return null;

  const hasCard = paymentMethod?.card?.hasCard ?? false;

  return (
    <div className="tenant-payment-method-card">
      <div className="tenant-payment-method-card__header">
        <div className="tenant-payment-method-card__title-row">
          <Icon name="bx-wallet" className="tenant-payment-method-card__icon" />
          <span className="tenant-payment-method-card__title">
            Payment Methods
          </span>
        </div>

        {!isLoading && (
          <div className="btn-group">
            <Button
              label={isUpdating ? "Redirecting..." : "Update Bank"}
              className="btn-primary btn-sm"
              type="button"
              onClick={onUpdate}
              loading={isUpdating}
              disabled={isUpdating}
            />
            <Button
              label={
                isUpdating
                  ? "Redirecting..."
                  : hasCard
                    ? "Update Card"
                    : "Add Card"
              }
              className="btn-secondary btn-sm"
              type="button"
              onClick={onAddCard}
              loading={isUpdating}
              disabled={isUpdating}
            />
            <Tooltip content="You must keep at least one payment method on file">
              <Button
                label={isUpdating ? "Redirecting..." : "Remove"}
                className="btn-secondary btn-sm"
                type="button"
                onClick={onRemove}
                loading={isUpdating}
                disabled={paymentMethod?.hasPaymentMethod}
              />
            </Tooltip>
          </div>
        )}
      </div>

      <div className="tenant-payment-method-card__body">
        {isLoading ? (
          <span className="tenant-payment-method-card__loading">
            Loading payment methods...
          </span>
        ) : (
          <>
            {/* Bank account row */}
            {paymentMethod?.hasPaymentMethod ? (
              <div className="tenant-payment-method-card__method">
                <Icon
                  name="bx-check-circle"
                  className="tenant-payment-method-card__status-icon tenant-payment-method-card__status-icon--ok"
                />
                <span className="tenant-payment-method-card__method-label">
                  {formatPaymentMethodLabel(paymentMethod)}
                </span>
                <span className="tenant-payment-method-card__badge">
                  Primary
                </span>
              </div>
            ) : (
              <div className="tenant-payment-method-card__method">
                <Icon
                  name="bx-error-circle"
                  className="tenant-payment-method-card__status-icon tenant-payment-method-card__status-icon--missing"
                />
                <span className="tenant-payment-method-card__method-label">
                  No bank account on file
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

            {/* Card row */}
            {hasCard && paymentMethod?.card ? (
              <div className="tenant-payment-method-card__method">
                <Icon
                  name="bx-credit-card"
                  className="tenant-payment-method-card__status-icon tenant-payment-method-card__status-icon--ok"
                />
                <span className="tenant-payment-method-card__method-label">
                  {formatCardLabel(paymentMethod.card)}
                </span>
                <span className="tenant-payment-method-card__badge">
                  Backup
                </span>
              </div>
            ) : (
              <div className="tenant-payment-method-card__method">
                <Icon
                  name="bx-credit-card"
                  className="tenant-payment-method-card__status-icon tenant-payment-method-card__status-icon--missing"
                />
                <span className="tenant-payment-method-card__method-label">
                  No backup card on file
                </span>
                <Button
                  label="Add Card"
                  className="btn btn-secondary btn-sm"
                  type="button"
                  onClick={onAddCard}
                  loading={isUpdating}
                  disabled={isUpdating}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
