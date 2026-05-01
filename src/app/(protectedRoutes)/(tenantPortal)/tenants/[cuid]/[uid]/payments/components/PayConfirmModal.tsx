"use client";

import React from "react";
import { Modal } from "@components/FormElements";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import {
  type PaymentListItem,
  PaymentRecordStatus,
} from "@interfaces/payment.interface";

interface PaymentMethodData {
  hasPaymentMethod: boolean;
  bankName?: string;
  last4?: string;
  accountType?: string;
  type?: string;
}

interface PayConfirmModalProps {
  payment: PaymentListItem | null;
  paymentMethod: PaymentMethodData | null;
  currency: string;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isProcessing: boolean;
  pmName?: string;
}

function formatType(type: string) {
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatMethodShort(pm: PaymentMethodData): string {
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
  isProcessing,
  pmName,
}: PayConfirmModalProps) {
  if (!payment) return null;

  const isRetry = payment.status === PaymentRecordStatus.FAILED;
  const paymentCurrency = payment.currency || currency;
  const amount = formatCurrency(payment.baseAmount, paymentCurrency);
  const fee = payment.processingFee
    ? formatCurrency(payment.processingFee, paymentCurrency)
    : null;
  const total = payment.amount
    ? formatCurrency(payment.amount, paymentCurrency)
    : amount;
  const dueDate = payment.dueDate
    ? formatDate(payment.dueDate, { displayFormat: "shortMonth" })
    : "—";
  const period = payment.period
    ? `${payment.period.month}/${payment.period.year}`
    : null;
  const hasLineItems = payment.lineItems && payment.lineItems.length > 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title={isRetry ? "Retry Payment" : "Confirm Payment"} />

      <Modal.Content>
        <div className="pay-confirm-modal__summary">
          <div className="pay-confirm-modal__row">
            <span className="pay-confirm-modal__label">Type</span>
            <span className="pay-confirm-modal__value">
              {formatType(payment.paymentType)}
            </span>
          </div>
          {period && (
            <div className="pay-confirm-modal__row">
              <span className="pay-confirm-modal__label">Period</span>
              <span className="pay-confirm-modal__value">{period}</span>
            </div>
          )}
          <div className="pay-confirm-modal__row">
            <span className="pay-confirm-modal__label">Due Date</span>
            <span className="pay-confirm-modal__value">{dueDate}</span>
          </div>
          {hasLineItems ? (
            payment.lineItems!.map((item, idx) => (
              <div key={idx} className="pay-confirm-modal__row">
                <span className="pay-confirm-modal__label">
                  {item.description}
                </span>
                <span className="pay-confirm-modal__value">
                  {formatCurrency(item.amountInCents, paymentCurrency)}
                </span>
              </div>
            ))
          ) : (
            <div className="pay-confirm-modal__row">
              <span className="pay-confirm-modal__label">Amount</span>
              <span className="pay-confirm-modal__value">{amount}</span>
            </div>
          )}
          {fee && (
            <div className="pay-confirm-modal__row">
              <span className="pay-confirm-modal__label">Processing fee</span>
              <span className="pay-confirm-modal__value">{fee}</span>
            </div>
          )}
          <div className="pay-confirm-modal__divider" />
          <div className="pay-confirm-modal__row pay-confirm-modal__row--total">
            <span className="pay-confirm-modal__label">Total charged</span>
            <span className="pay-confirm-modal__value">{total}</span>
          </div>

          {paymentMethod?.hasPaymentMethod && (
            <div className="pay-confirm-modal__method">
              <i className="bx bx-bank" />
              <span>{formatMethodShort(paymentMethod)}</span>
            </div>
          )}
        </div>

        <p className="pay-confirm-modal__disclosure">
          {isRetry ? (
            <>
              By clicking <strong>Retry Payment</strong>, you are re-attempting
              a previously failed charge. {pmName ?? "Your property manager"}{" "}
              will charge the amount above to your linked bank account.
            </>
          ) : (
            <>
              By clicking <strong>Confirm Payment</strong>, you authorize{" "}
              {pmName ?? "your property manager"} to charge the amount above to
              your linked bank account. This payment cannot be reversed once
              submitted.
            </>
          )}
        </p>
      </Modal.Content>

      <Modal.Footer>
        <div className="btn-group btn-group--row">
          <Button
            label={isProcessing ? "Cancelling..." : "Cancel"}
            className="btn btn-ghost"
            type="button"
            onClick={onClose}
            loading={isProcessing}
            disabled={isProcessing}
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
            disabled={isProcessing}
          />
        </div>
      </Modal.Footer>
    </Modal>
  );
}
