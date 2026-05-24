"use client";

import { Icon } from "@components/Icon";
import React, { ChangeEvent } from "react";
import { useTabsContext } from "@components/Tab";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentMethod,
} from "@interfaces/payment.interface";
import {
  SearchableSelect,
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
  Select,
} from "@components/FormElements";

import { useRecordPaymentForm } from "../hooks/useRecordPaymentForm";

interface RecordManualPaymentTabProps {
  cuid: string;
}

const PAYMENT_TYPE_OPTIONS = [
  { label: "Rent", value: PaymentRecordType.RENT },
  { label: "Maintenance", value: PaymentRecordType.MAINTENANCE },
  { label: "Late Fee", value: PaymentRecordType.LATE_FEE },
  { label: "Security Deposit", value: PaymentRecordType.SECURITY_DEPOSIT },
  { label: "Deposit Refund", value: PaymentRecordType.DEPOSIT_REFUND },
];

const PAYMENT_METHOD_OPTIONS = [
  { label: "Cash", value: PaymentMethod.CASH },
  { label: "Check", value: PaymentMethod.CHECK },
  { label: "Bank Transfer", value: PaymentMethod.BANK_TRANSFER },
  { label: "Other", value: PaymentMethod.OTHER },
];

const PAYMENT_STATUS_OPTIONS = [
  { label: "Paid", value: PaymentRecordStatus.PAID },
  { label: "Pending", value: PaymentRecordStatus.PENDING },
  { label: "Failed", value: PaymentRecordStatus.FAILED },
  { label: "Cancelled", value: PaymentRecordStatus.CANCELLED },
];

export const RecordManualPaymentTab: React.FC<RecordManualPaymentTabProps> = ({
  cuid,
}) => {
  const { setActiveTabId } = useTabsContext();
  const {
    form,
    status,
    setStatus,
    receiptFile,
    groupedOptions,
    totalAmount,
    currencySymbol,
    isRecording,
    handleFileChange,
    handleSubmit,
    handleReset,
    setReceiptFile,
    hasMoreLeases,
    isLoadingMoreLeases,
    fetchNextLeases,
  } = useRecordPaymentForm(cuid, {
    onSuccess: () => setActiveTabId("rent-payments"),
  });

  const values = form.values;

  return (
    <div className="record-manual-payment-tab">
      <div className="modal-notice">
        <Icon name="bx-info-circle" />
        <p>
          Record a payment that was received outside the system (cash, check,
          bank transfer). This will be marked as paid immediately.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors.leaseOrTenant as string) ?? "",
              touched:
                form.isTouched("leaseOrTenant") || !!form.errors.leaseOrTenant,
            }}
          >
            <FormLabel htmlFor="leaseOrTenant" label="Lease" required />
            <SearchableSelect
              id="leaseOrTenant"
              name="leaseOrTenant"
              value={values.leaseOrTenant}
              onChange={(val) => form.setFieldValue("leaseOrTenant", val)}
              grouped
              groupedOptions={groupedOptions}
              placeholder="Search active leases..."
              disabled={isRecording}
              onLoadMore={fetchNextLeases}
              hasMore={hasMoreLeases}
              isLoadingMore={isLoadingMoreLeases}
            />
          </FormField>
        </div>

        <div className="form-row-2">
          <FormField
            error={{
              msg: (form.errors.paymentType as string) ?? "",
              touched:
                form.isTouched("paymentType") || !!form.errors.paymentType,
            }}
          >
            <FormLabel htmlFor="paymentType" label="Payment Type" required />
            <Select
              id="paymentType"
              name="paymentType"
              value={values.paymentType}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                form.setFieldValue(
                  "paymentType",
                  e.target.value as PaymentRecordType
                )
              }
              options={PAYMENT_TYPE_OPTIONS}
              disabled={isRecording}
            />
          </FormField>

          <FormField
            error={{
              msg: (form.errors.paymentMethod as string) ?? "",
              touched:
                form.isTouched("paymentMethod") || !!form.errors.paymentMethod,
            }}
          >
            <FormLabel
              htmlFor="paymentMethod"
              label="Payment Method"
              required
            />
            <Select
              id="paymentMethod"
              name="paymentMethod"
              value={values.paymentMethod}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                form.setFieldValue(
                  "paymentMethod",
                  e.target.value as PaymentMethod
                )
              }
              options={PAYMENT_METHOD_OPTIONS}
              disabled={isRecording}
            />
          </FormField>
        </div>

        <div className="form-row-2">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="status" label="Payment Status" required />
            <Select
              id="status"
              name="status"
              value={status}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setStatus(e.target.value as PaymentRecordStatus)
              }
              options={PAYMENT_STATUS_OPTIONS}
              disabled={isRecording}
            />
            <small className="field-hint">Current payment status</small>
          </FormField>

          <FormField
            error={{
              msg: (form.errors.paidAt as string) ?? "",
              touched: form.isTouched("paidAt") || !!form.errors.paidAt,
            }}
          >
            <FormLabel htmlFor="paidAt" label="Payment Date" required />
            <DatePicker
              id="paidAt"
              name="paidAt"
              value={values.paidAt}
              onChange={(val) => form.setFieldValue("paidAt", val)}
              disabled={isRecording}
              hasError={
                (!!form.errors.paidAt && form.isTouched("paidAt")) ||
                !!form.errors.paidAt
              }
              placeholder="Select payment date"
            />
            <small className="field-hint">When payment was received</small>
          </FormField>
        </div>

        <div className="form-row-2">
          <FormField
            error={{
              msg: (form.errors.baseAmount as string) ?? "",
              touched: form.isTouched("baseAmount") || !!form.errors.baseAmount,
            }}
          >
            <FormLabel
              htmlFor="baseAmount"
              label={`Base Amount (${currencySymbol})`}
              required
            />
            <FormInput
              type="number"
              id="baseAmount"
              name="baseAmount"
              value={values.baseAmount || ""}
              onChange={(e) =>
                form.setFieldValue(
                  "baseAmount",
                  e.target.value ? Number(e.target.value) : 0
                )
              }
              placeholder="1500.00"
              step="0.01"
              min="0"
              disabled={isRecording}
              hasError={
                (!!form.errors.baseAmount && form.isTouched("baseAmount")) ||
                !!form.errors.baseAmount
              }
            />
            <small className="field-hint">Payment amount before fees</small>
          </FormField>

          <FormField
            error={{
              msg: (form.errors.processingFee as string) ?? "",
              touched:
                form.isTouched("processingFee") || !!form.errors.processingFee,
            }}
          >
            <FormLabel
              htmlFor="processingFee"
              label={`Processing Fee (${currencySymbol})`}
            />
            <FormInput
              type="number"
              id="processingFee"
              name="processingFee"
              value={values.processingFee || ""}
              onChange={(e) =>
                form.setFieldValue(
                  "processingFee",
                  e.target.value ? Number(e.target.value) : 0
                )
              }
              placeholder="0.00"
              step="0.01"
              min="0"
              disabled={isRecording}
              hasError={
                (!!form.errors.processingFee &&
                  form.isTouched("processingFee")) ||
                !!form.errors.processingFee
              }
            />
            <small className="field-hint">Platform or gateway fees</small>
          </FormField>
        </div>

        {values.baseAmount > 0 && (
          <div className="form-fields">
            <div className="payment-total">
              <strong>Total Amount:</strong> {currencySymbol}
              {totalAmount.toFixed(2)}
            </div>
          </div>
        )}

        {values.paymentType === PaymentRecordType.RENT && values.paidAt && (
          <div className="form-fields">
            <div className="modal-notice">
              <Icon name="bx-info-circle" />
              <span>
                Billing period will be set to{" "}
                {new Date(values.paidAt).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}{" "}
                based on payment date
              </span>
            </div>
          </div>
        )}

        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="description" label="Notes (Optional)" />
            <TextArea
              id="description"
              name="description"
              rows={3}
              value={values.description ?? ""}
              onChange={(e) =>
                form.setFieldValue("description", e.target.value)
              }
              placeholder="e.g., Cash payment received at office"
              disabled={isRecording}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="receipt" label="Receipt (Optional)" />
            <div className="file-upload-field">
              <input
                type="file"
                id="receipt"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                disabled={isRecording}
                className="file-input-hidden"
              />
              <label htmlFor="receipt" className="file-upload-label">
                <Icon name="bx-cloud-upload" />
                <span>
                  {receiptFile ? receiptFile.name : "Click to upload receipt"}
                </span>
              </label>
              {receiptFile && (
                <button
                  type="button"
                  onClick={() => setReceiptFile(null)}
                  className="file-clear-btn"
                  disabled={isRecording}
                >
                  <Icon name="bx-x" />
                </button>
              )}
            </div>
            <small className="field-hint">
              Upload receipt image or PDF (max 5MB)
            </small>
          </FormField>
        </div>

        <div className="form-actions">
          <div className="btn-group">
            <Button
              type="button"
              label="Reset"
              className="btn-default"
              onClick={handleReset}
              icon={<Icon name="bx-refresh" />}
              disabled={isRecording}
            />
            <Button
              type="submit"
              className="btn-success"
              label={isRecording ? "Recording..." : "Record Manual Payment"}
              icon={
                <i
                  className={
                    isRecording
                      ? "bx bx-loader-alt bx-spin"
                      : "bx bx-check-circle"
                  }
                />
              }
              disabled={isRecording}
            />
          </div>
        </div>
      </form>
    </div>
  );
};
