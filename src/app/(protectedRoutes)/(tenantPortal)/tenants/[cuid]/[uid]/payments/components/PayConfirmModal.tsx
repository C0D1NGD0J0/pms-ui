"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { humanize } from "@utils/helpers";
import { useTranslations } from "next-intl";
import { Modal } from "@components/FormElements";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import {
  type PaymentMethodData,
  type PaymentListItem,
  PaymentRecordStatus,
  type PaymentRecord,
} from "@interfaces/payment.interface";

interface PayConfirmModalProps {
  payment: PaymentListItem | PaymentRecord | null;
  paymentMethod: PaymentMethodData | null;
  currency: string;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onPayWithCard: () => void;
  isProcessing: boolean;
  isRedirecting?: boolean;
  pmName?: string;
  preferCard?: boolean;
}

function formatMethodShort(pm: PaymentMethodData): string {
  // Paystack's saved method is the card used on the first payment
  if (pm.provider === "paystack" && pm.card?.last4) {
    const brand = pm.card.brand
      ? pm.card.brand.charAt(0).toUpperCase() + pm.card.brand.slice(1)
      : "Card";
    return `${brand} ···· ${pm.card.last4}`;
  }
  if (pm.last4) {
    const label = pm.bankName
      ? `${pm.bankName.charAt(0).toUpperCase() + pm.bankName.slice(1)} ···· ${pm.last4}`
      : `···· ${pm.last4}`;
    return label;
  }
  return pm.bankName ?? "Bank account on file";
}

export function PayConfirmModal({
  payment,
  paymentMethod,
  currency,
  isOpen,
  onClose,
  onConfirm,
  onPayWithCard,
  isProcessing,
  isRedirecting = false,
  pmName,
  preferCard = false,
}: PayConfirmModalProps) {
  const t = useTranslations("tenantPortal.payments.payModal");
  if (!payment) return null;

  const isPaystack = paymentMethod?.provider === "paystack";
  const isRetry = payment.status === PaymentRecordStatus.FAILED;
  const hasBankAccount = !!paymentMethod?.hasPaymentMethod;
  const failureReason = (payment.failure?.reason ?? "").toLowerCase();
  const isBankLimitFailure =
    failureReason.includes("limit") ||
    failureReason.includes("bank debit failed") ||
    failureReason.includes("acss");
  const useCardDefault = preferCard || !hasBankAccount || isBankLimitFailure;
  const paymentCurrency = payment.currency || currency;
  const dueDate = payment.dueDate
    ? formatDate(payment.dueDate, { displayFormat: "shortMonth" })
    : "—";
  const hasLineItems = !!(payment.lineItems && payment.lineItems.length > 0);
  const totalAmount = hasLineItems
    ? payment.lineItems!.reduce((s, li) => s + li.amountInCents, 0)
    : (payment.baseAmount ?? 0);

  const isDisabled = isProcessing || isRedirecting;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title={isRetry ? "Retry Payment" : "Confirm Payment"} />

      <Modal.Content>
        <div className="pcm">
          {/* ── Section 1: Payment Summary ── */}
          <div className="pcm__section">
            <span className="pcm__section-label">Payment Summary</span>
            <div className="pcm__identity">
              <span className="pcm__type-badge">
                {humanize(payment.paymentType)}
              </span>
              <span className="pcm__due-label">Due {dueDate}</span>
            </div>

            {hasLineItems ? (
              <div className="pcm__breakdown">
                {payment.lineItems!.map((item, idx) => (
                  <div key={idx} className="pcm__breakdown-row">
                    <span className="pcm__breakdown-desc">
                      {item.description}
                    </span>
                    <span className="pcm__breakdown-amount">
                      {formatCurrency(item.amountInCents, paymentCurrency)}
                    </span>
                  </div>
                ))}
                <div className="pcm__breakdown-row pcm__breakdown-row--total">
                  <span className="pcm__breakdown-desc">Total due</span>
                  <span className="pcm__breakdown-amount">
                    {formatCurrency(totalAmount, paymentCurrency)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="pcm__breakdown">
                <div className="pcm__breakdown-row pcm__breakdown-row--total">
                  <span className="pcm__breakdown-desc">Total due</span>
                  <span className="pcm__breakdown-amount">
                    {formatCurrency(totalAmount, paymentCurrency)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* ── Section 2: Payment Method ── */}
          <div className="pcm__section">
            <span className="pcm__section-label">Payment Method</span>
            {useCardDefault ? (
              <div className="pcm__method">
                <div className="pcm__method-icon-wrap">
                  <Icon name="bx-credit-card" />
                </div>
                <div className="pcm__method-details">
                  <span className="pcm__method-name">Pay by card</span>
                  <span className="pcm__method-sub">
                    {t("secureCardCheckout")}
                  </span>
                </div>
                <Icon name="bx-check-circle" className="pcm__method-check" />
              </div>
            ) : (
              <div className="pcm__method">
                <div className="pcm__method-icon-wrap">
                  <Icon name={isPaystack ? "bx-credit-card" : "bx-bank"} />
                </div>
                <div className="pcm__method-details">
                  <span className="pcm__method-name">
                    {formatMethodShort(paymentMethod!)}
                  </span>
                  <span className="pcm__method-sub">
                    {isPaystack ? t("savedCard") : "Bank account · Verified"}
                  </span>
                </div>
                <Icon name="bx-check-circle" className="pcm__method-check" />
              </div>
            )}
          </div>

          <p className="pcm__disclosure">
            {useCardDefault ? (
              <>
                {isBankLimitFailure && (
                  <>Your bank debit could not process this amount. </>
                )}
                You&apos;ll be redirected to complete your payment securely via
                card.
                {isPaystack && <> {t("cardSavedOnFirstPayment")}</>}
              </>
            ) : isPaystack ? (
              t("chargeSavedCard", {
                pmName: pmName ?? t("yourPropertyManager"),
              })
            ) : isRetry ? (
              <>
                By clicking <strong>Retry Payment</strong>, you are
                re-attempting a previously failed charge.{" "}
                {pmName ?? "Your property manager"} will debit the amount above
                from your linked bank account.
              </>
            ) : (
              <>
                By clicking <strong>Confirm Payment</strong>, you authorize{" "}
                {pmName ?? "your property manager"} to debit the amount above
                from your linked bank account. This cannot be reversed once
                submitted.
              </>
            )}
          </p>
        </div>
      </Modal.Content>

      <Modal.Footer>
        {useCardDefault ? (
          <>
            <div className="pcm__actions-primary">
              <Button
                label="Cancel"
                className="btn btn-outline"
                type="button"
                onClick={onClose}
                disabled={isDisabled}
              />
              <Button
                label={isRedirecting ? "Redirecting..." : "Pay with Card"}
                className="btn btn-primary"
                type="button"
                onClick={onPayWithCard}
                loading={isRedirecting}
                disabled={isDisabled}
              />
            </div>
            {hasBankAccount && !isBankLimitFailure && (
              <button
                type="button"
                className="pcm__card-fallback"
                onClick={onConfirm}
                disabled={isDisabled}
              >
                {isPaystack
                  ? t("paySavedCardInstead")
                  : "Pay with bank debit instead"}
              </button>
            )}
          </>
        ) : (
          <>
            <div className="pcm__actions-primary">
              <Button
                label="Cancel"
                className="btn btn-outline"
                type="button"
                onClick={onClose}
                disabled={isDisabled}
              />
              <Button
                label={
                  isProcessing
                    ? "Processing..."
                    : isRetry
                      ? "Retry Payment"
                      : "Confirm Payment"
                }
                className="btn btn-primary"
                type="button"
                onClick={onConfirm}
                loading={isProcessing}
                disabled={isDisabled}
              />
            </div>
            <button
              type="button"
              className="pcm__card-fallback"
              onClick={onPayWithCard}
              disabled={isDisabled}
            >
              Pay with card instead
            </button>
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
}
