"use client";

import { useState } from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import type {
  StripePaymentMethodType,
  PaymentMethodCardInfo,
  PaymentMethodData,
} from "@interfaces/payment.interface";

interface PaymentMethodCardProps {
  paymentMethod: PaymentMethodData | null;
  isLoading: boolean;
  onUpdate: () => void;
  onAddCard: () => void;
  onRemove: () => void;
  isUpdating: boolean;
  onlinePaymentsEnabled: boolean;
}

const DEBIT_TYPE_LABELS: Record<StripePaymentMethodType, string> = {
  acss_debit: "Pre-authorized debit",
  us_bank_account: "ACH direct debit",
  sepa_debit: "SEPA direct debit",
  bacs_debit: "Bacs direct debit",
  card: "",
};

function formatBankLabel(pm: PaymentMethodData): string {
  const parts: string[] = [];
  if (pm.bankName) {
    parts.push(pm.bankName.charAt(0).toUpperCase() + pm.bankName.slice(1));
  } else if (pm.type) {
    parts.push(
      pm.type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    );
  } else {
    parts.push("Bank account");
  }
  if (pm.last4) parts.push(`···· ${pm.last4}`);
  return parts.join(" ");
}

function formatCardLabel(card: PaymentMethodCardInfo): string {
  const parts: string[] = [];
  if (card.brand) {
    parts.push(card.brand.charAt(0).toUpperCase() + card.brand.slice(1));
  } else {
    parts.push("Card");
  }
  if (card.last4) parts.push(`···· ${card.last4}`);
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
  const [isManaging, setIsManaging] = useState(false);

  if (!onlinePaymentsEnabled) return null;

  const hasBank = paymentMethod?.hasPaymentMethod ?? false;
  const hasCard = paymentMethod?.card?.hasCard ?? false;
  const methodCount = (hasBank ? 1 : 0) + (hasCard ? 1 : 0);
  const canRemove = methodCount > 1;

  return (
    <div className="pm-compact">
      <div className="pm-compact__header">
        <span className="pm-compact__title">
          <Icon name="bx-lock-alt" />
          Payment Methods
        </span>
        {!isLoading && methodCount > 0 && (
          <button
            className="pm-compact__manage"
            onClick={() => setIsManaging(!isManaging)}
            type="button"
          >
            {isManaging ? "Done" : "Manage"}{" "}
            <Icon name={isManaging ? "bx-check" : "bx-right-arrow-alt"} />
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="pm-compact__item">
          <span className="pm-compact__sub">
            Loading payment methods...
          </span>
        </div>
      ) : (
        <>
          {/* Bank account */}
          {hasBank ? (
            <>
              <div className="pm-compact__item">
                <div className="pm-compact__icon pm-compact__icon--bank">
                  <Icon name="bx-building" />
                </div>
                <div className="pm-compact__info">
                  <div className="pm-compact__name">
                    {formatBankLabel(paymentMethod!)}
                    <span className="pm-compact__badge pm-compact__badge--primary">
                      Primary
                    </span>
                  </div>
                  <div className="pm-compact__sub">
                    {paymentMethod!.accountType || "Checking"} &middot;
                    Auto-debit enabled
                    {paymentMethod?.type &&
                      paymentMethod.type !== "card" &&
                      ` · ${DEBIT_TYPE_LABELS[paymentMethod.type as StripePaymentMethodType] || paymentMethod.type}`}
                  </div>
                </div>
                {isManaging ? (
                  <Button
                    label={canRemove ? "Remove" : "Required"}
                    className={`pm-compact__action ${canRemove ? "pm-compact__action--danger" : ""}`}
                    type="button"
                    onClick={canRemove ? onRemove : undefined}
                    disabled={!canRemove || isUpdating}
                  />
                ) : (
                  <Button
                    label={isUpdating ? "..." : "Update"}
                    className="pm-compact__action"
                    type="button"
                    onClick={onUpdate}
                    disabled={isUpdating}
                  />
                )}
              </div>
            </>
          ) : (
            <div className="pm-compact__item">
              <div className="pm-compact__icon pm-compact__icon--empty">
                <Icon name="bx-building" />
              </div>
              <div className="pm-compact__info">
                <div className="pm-compact__name pm-compact__name--muted">
                  No bank account on file
                </div>
                <div className="pm-compact__sub">
                  Add a bank account to enable auto-debit payments
                </div>
              </div>
              <Button
                label={isUpdating ? "..." : "Add"}
                className="pm-compact__action pm-compact__action--primary"
                type="button"
                onClick={onUpdate}
                disabled={isUpdating}
              />
            </div>
          )}

          {/* Card */}
          {hasCard && paymentMethod?.card ? (
            <div className="pm-compact__item">
              <div className="pm-compact__icon pm-compact__icon--card">
                <Icon name="bx-credit-card" />
              </div>
              <div className="pm-compact__info">
                <div className="pm-compact__name">
                  {formatCardLabel(paymentMethod.card)}
                  <span className="pm-compact__badge pm-compact__badge--backup">
                    Backup
                  </span>
                </div>
                <div className="pm-compact__sub">
                  Charged if bank payment fails
                </div>
              </div>
              {isManaging ? (
                <Button
                  label={canRemove ? "Remove" : "Required"}
                  className={`pm-compact__action ${canRemove ? "pm-compact__action--danger" : ""}`}
                  type="button"
                  onClick={canRemove ? onRemove : undefined}
                  disabled={!canRemove || isUpdating}
                />
              ) : (
                <Button
                  label={isUpdating ? "..." : "Update"}
                  className="pm-compact__action"
                  type="button"
                  onClick={onAddCard}
                  disabled={isUpdating}
                />
              )}
            </div>
          ) : (
            <button
              className="pm-compact__add"
              onClick={!isUpdating ? onAddCard : undefined}
              disabled={isUpdating}
              type="button"
            >
              <Icon name="bx-plus" />
              Add a backup card in case bank payment fails
            </button>
          )}
        </>
      )}
    </div>
  );
}
