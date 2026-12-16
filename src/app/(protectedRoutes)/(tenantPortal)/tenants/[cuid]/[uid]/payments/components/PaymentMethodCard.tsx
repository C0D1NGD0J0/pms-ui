"use client";

import { useState } from "react";
import { Icon } from "@components/Icon";
import { humanize } from "@utils/helpers";
import { useTranslations } from "next-intl";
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
    parts.push(humanize(pm.type));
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
  const t = useTranslations("tenantPortal.payments.savedCard");

  if (!onlinePaymentsEnabled) return null;

  const hasBank = paymentMethod?.hasPaymentMethod ?? false;
  const hasCard = paymentMethod?.card?.hasCard ?? false;
  const methodCount = (hasBank ? 1 : 0) + (hasCard ? 1 : 0);
  const canRemove = methodCount > 1;

  if (isLoading) {
    return (
      <div className="pm-compact">
        <div className="pm-compact__sub">Loading payment methods...</div>
      </div>
    );
  }

  // Paystack has no bank debit: the card from the first card payment is used for autopay
  if (paymentMethod?.provider === "paystack") {
    const card = paymentMethod.card;
    return (
      <div className="pm-compact">
        <div className="pm-compact__card panel">
          <div className="pm-compact__card-header">
            <span className="pm-compact__card-title">
              <Icon name="bx-credit-card" />
              {t("title")}
            </span>
            {card?.hasCard && (
              <Button
                label={isUpdating ? "..." : t("remove")}
                className="pm-compact__action pm-compact__action--danger"
                type="button"
                onClick={onRemove}
                disabled={isUpdating}
              />
            )}
          </div>
          <div className="pm-compact__card-body">
            {card?.hasCard ? (
              <>
                <div className="pm-compact__name">{formatCardLabel(card)}</div>
                <div className="pm-compact__sub">{t("savedHint")}</div>
              </>
            ) : (
              <>
                <div className="pm-compact__name pm-compact__name--muted">
                  {t("none")}
                </div>
                <div className="pm-compact__sub">{t("noneHint")}</div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pm-compact">
      {methodCount > 0 && (
        <div className="pm-compact__manage-row">
          <button
            className="pm-compact__manage"
            onClick={() => setIsManaging(!isManaging)}
            type="button"
          >
            {isManaging ? "Done" : "Manage"}{" "}
            <Icon name={isManaging ? "bx-check" : "bx-right-arrow-alt"} />
          </button>
        </div>
      )}

      <div className="pm-compact--grid">
        {/* Bank account card */}
        <div className="pm-compact__card panel">
          <div className="pm-compact__card-header">
            <span className="pm-compact__card-title">
              <Icon name="bx-building" />
              Bank Account
              {hasBank && (
                <span className="pm-compact__badge pm-compact__badge--primary">
                  Primary
                </span>
              )}
            </span>
            {hasBank ? (
              isManaging ? (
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
              )
            ) : (
              <Button
                label={isUpdating ? "..." : "Add"}
                className="pm-compact__action pm-compact__action--primary"
                type="button"
                onClick={onUpdate}
                disabled={isUpdating}
              />
            )}
          </div>
          <div className="pm-compact__card-body">
            {hasBank ? (
              <>
                <div className="pm-compact__name">
                  {formatBankLabel(paymentMethod!)}
                </div>
                <div className="pm-compact__sub">
                  {paymentMethod!.accountType || "Checking"} &middot; Auto-debit
                  enabled
                  {paymentMethod?.type &&
                    paymentMethod.type !== "card" &&
                    ` · ${DEBIT_TYPE_LABELS[paymentMethod.type as StripePaymentMethodType] || paymentMethod.type}`}
                </div>
              </>
            ) : (
              <>
                <div className="pm-compact__name pm-compact__name--muted">
                  No bank account on file
                </div>
                <div className="pm-compact__sub">
                  Add a bank account to enable auto-debit payments
                </div>
              </>
            )}
          </div>
        </div>

        {/* Card */}
        <div className="pm-compact__card panel">
          <div className="pm-compact__card-header">
            <span className="pm-compact__card-title">
              <Icon name="bx-credit-card" />
              Backup Card
              {hasCard && (
                <span className="pm-compact__badge pm-compact__badge--backup">
                  Backup
                </span>
              )}
            </span>
            {hasCard && paymentMethod?.card ? (
              isManaging ? (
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
              )
            ) : (
              <Button
                label={isUpdating ? "..." : "Add Card"}
                className="pm-compact__action pm-compact__action--primary"
                type="button"
                onClick={onAddCard}
                disabled={isUpdating}
              />
            )}
          </div>
          <div className="pm-compact__card-body">
            {hasCard && paymentMethod?.card ? (
              <>
                <div className="pm-compact__name">
                  {formatCardLabel(paymentMethod.card)}
                </div>
                <div className="pm-compact__sub">
                  Charged if bank payment fails
                </div>
              </>
            ) : (
              <>
                <div className="pm-compact__name pm-compact__name--muted">
                  No backup card on file
                </div>
                <div className="pm-compact__sub">
                  Add a card in case bank payment fails
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
