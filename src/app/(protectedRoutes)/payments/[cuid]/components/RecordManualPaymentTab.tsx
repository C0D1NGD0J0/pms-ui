"use client";

import React, { ChangeEvent } from "react";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentMethod,
} from "@interfaces/payment.interface";
import {
  SelectOptionGroup,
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
  const {
    selectedValue,
    paymentType,
    paymentMethod,
    status,
    baseAmount,
    processingFee,
    paidAt,
    description,
    receiptFile,
    errors,
    touched,
    groupedOptions,
    totalAmount,
    currencySymbol,
    isRecording,
    setField,
    handleFileChange,
    handleSubmit,
    handleReset,
  } = useRecordPaymentForm(cuid);

  return (
    <div className="record-manual-payment-tab">
      <div className="modal-notice">
        <i className="bx bx-info-circle"></i>
        <p>
          Record a payment that was received outside the system (cash, check,
          bank transfer). This will be marked as paid immediately.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-fields">
          <FormField
            error={{
              msg: errors.selectedValue || "",
              touched: touched.selectedValue || false,
            }}
          >
            <FormLabel htmlFor="leaseOrTenant" label="Lease" required />
            <Select
              id="leaseOrTenant"
              name="leaseOrTenant"
              value={selectedValue}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setField.selectedValue(e.target.value)
              }
              grouped={true}
              groupedOptions={groupedOptions}
              searchable={true}
              options={[]}
              placeholder="Search active leases..."
              disabled={isRecording}
            />
          </FormField>
        </div>

        <div className="form-row-2">
          <FormField
            error={{
              msg: errors.paymentType || "",
              touched: touched.paymentType || false,
            }}
          >
            <FormLabel htmlFor="paymentType" label="Payment Type" required />
            <Select
              id="paymentType"
              name="paymentType"
              value={paymentType}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setField.paymentType(e.target.value as PaymentRecordType)
              }
              options={PAYMENT_TYPE_OPTIONS}
              disabled={isRecording}
            />
          </FormField>

          <FormField
            error={{
              msg: errors.paymentMethod || "",
              touched: touched.paymentMethod || false,
            }}
          >
            <FormLabel htmlFor="paymentMethod" label="Payment Method" required />
            <Select
              id="paymentMethod"
              name="paymentMethod"
              value={paymentMethod}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setField.paymentMethod(e.target.value as PaymentMethod)
              }
              options={PAYMENT_METHOD_OPTIONS}
              disabled={isRecording}
            />
          </FormField>
        </div>

        <div className="form-row-2">
          <FormField
            error={{
              msg: errors.status || "",
              touched: touched.status || false,
            }}
          >
            <FormLabel htmlFor="status" label="Payment Status" required />
            <Select
              id="status"
              name="status"
              value={status}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setField.status(e.target.value as PaymentRecordStatus)
              }
              options={PAYMENT_STATUS_OPTIONS}
              disabled={isRecording}
            />
            <small className="field-hint">Current payment status</small>
          </FormField>

          <FormField
            error={{
              msg: errors.paidAt || "",
              touched: touched.paidAt || false,
            }}
          >
            <FormLabel htmlFor="paidAt" label="Payment Date" required />
            <FormInput
              type="date"
              id="paidAt"
              name="paidAt"
              value={paidAt}
              onChange={(e) => setField.paidAt(e.target.value)}
              disabled={isRecording}
              hasError={!!errors.paidAt && touched.paidAt}
            />
            <small className="field-hint">When payment was received</small>
          </FormField>
        </div>

        <div className="form-row-2">
          <FormField
            error={{
              msg: errors.baseAmount || "",
              touched: touched.baseAmount || false,
            }}
          >
            <FormLabel htmlFor="baseAmount" label="Base Amount ($)" required />
            <FormInput
              type="number"
              id="baseAmount"
              name="baseAmount"
              value={baseAmount}
              onChange={(e) => setField.baseAmount(e.target.value)}
              placeholder="1500.00"
              step="0.01"
              min="0"
              disabled={isRecording}
              hasError={!!errors.baseAmount && touched.baseAmount}
            />
            <small className="field-hint">Payment amount before fees</small>
          </FormField>

          <FormField
            error={{
              msg: errors.processingFee || "",
              touched: touched.processingFee || false,
            }}
          >
            <FormLabel htmlFor="processingFee" label="Processing Fee ($)" />
            <FormInput
              type="number"
              id="processingFee"
              name="processingFee"
              value={processingFee}
              onChange={(e) => setField.processingFee(e.target.value)}
              placeholder="0.00"
              step="0.01"
              min="0"
              disabled={isRecording}
              hasError={!!errors.processingFee && touched.processingFee}
            />
            <small className="field-hint">Platform or gateway fees</small>
          </FormField>
        </div>

        {baseAmount && (
          <div className="form-fields">
            <div className="payment-total">
              <strong>Total Amount:</strong> {currencySymbol}
              {totalAmount.toFixed(2)}
            </div>
          </div>
        )}

        {paymentType === PaymentRecordType.RENT && paidAt && (
          <div className="form-fields">
            <div className="modal-notice">
              <i className="bx bx-info-circle"></i>
              <span>
                Billing period will be set to{" "}
                {new Date(paidAt).toLocaleDateString("en-US", {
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
              value={description}
              onChange={(e) => setField.description(e.target.value)}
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
                <i className="bx bx-cloud-upload"></i>
                <span>
                  {receiptFile ? receiptFile.name : "Click to upload receipt"}
                </span>
              </label>
              {receiptFile && (
                <button
                  type="button"
                  onClick={() => setField.receiptFile(null)}
                  className="file-clear-btn"
                  disabled={isRecording}
                >
                  <i className="bx bx-x"></i>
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
              icon={<i className="bx bx-refresh"></i>}
              disabled={isRecording}
            />
            <Button
              type="submit"
              className="btn-success"
              label={isRecording ? "Recording..." : "Record Manual Payment"}
              icon={
                <i
                  className={
                    isRecording ? "bx bx-loader-alt bx-spin" : "bx bx-check-circle"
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
