"use client";

import { Icon } from "@components/Icon";
import React, { ChangeEvent } from "react";
import { useTranslations } from "next-intl";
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

import {
  useRecordPaymentForm,
  type EntryMode,
} from "../hooks/useRecordPaymentForm";

interface RecordManualPaymentTabProps {
  cuid: string;
  onNavigate?: (tab: string) => void;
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

const ENTRY_MODE_OPTIONS: { label: string; value: EntryMode }[] = [
  { label: "Select Lease", value: "lease" },
  { label: "Select Property", value: "property" },
];

export const RecordManualPaymentTab: React.FC<RecordManualPaymentTabProps> = ({
  cuid,
  onNavigate,
}) => {
  const t = useTranslations("payments");
  const tc = useTranslations("common.actions");
  const {
    form,
    status,
    setStatus,
    entryMode,
    handleEntryModeChange,
    receiptFile,
    groupedOptions,
    propertyOptions,
    unitOptions,
    showUnitField,
    isLoadingProperties,
    totalAmount,
    currencySymbol,
    isRecording,
    isScanning,
    handleFileChange,
    handleSubmit,
    handleReset,
    setReceiptFile,
    hasMoreLeases,
    isLoadingMoreLeases,
    fetchNextLeases,
  } = useRecordPaymentForm(cuid, {
    onSuccess: () => onNavigate?.("rent-payments"),
  });

  const values = form.values;

  return (
    <div className="record-manual-payment-tab">
      <div className="modal-notice">
        <Icon name="bx-info-circle" />
        <p>{t("manual.description")}</p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Entry mode toggle */}
        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="entryMode" label="Link payment to" required />
            <Select
              id="entryMode"
              name="entryMode"
              value={entryMode}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                handleEntryModeChange(e.target.value as EntryMode)
              }
              options={ENTRY_MODE_OPTIONS}
              disabled={isRecording}
            />
          </FormField>
        </div>

        {/* Lease mode: searchable lease select */}
        {entryMode === "lease" && (
          <div className="form-fields">
            <FormField
              error={{
                msg: (form.errors.leaseOrTenant as string) ?? "",
                touched:
                  form.isTouched("leaseOrTenant") ||
                  !!form.errors.leaseOrTenant,
              }}
            >
              <FormLabel
                htmlFor="leaseOrTenant"
                label={t("create.lease")}
                required
              />
              <SearchableSelect
                id="leaseOrTenant"
                name="leaseOrTenant"
                value={values.leaseOrTenant ?? ""}
                onChange={(val) => form.setFieldValue("leaseOrTenant", val)}
                grouped
                groupedOptions={groupedOptions}
                placeholder={t("create.searchLeases")}
                disabled={isRecording}
                onLoadMore={fetchNextLeases}
                hasMore={hasMoreLeases}
                isLoadingMore={isLoadingMoreLeases}
              />
            </FormField>
          </div>
        )}

        {/* Property mode: property + unit + tenant selects */}
        {entryMode === "property" && (
          <>
            <div className="form-fields">
              <FormField
                error={{
                  msg: (form.errors.propertyId as string) ?? "",
                  touched:
                    form.isTouched("propertyId") || !!form.errors.propertyId,
                }}
              >
                <FormLabel htmlFor="propertyId" label="Property" required />
                <Select
                  id="propertyId"
                  name="propertyId"
                  value={values.propertyId ?? ""}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                    form.setFieldValue("propertyId", e.target.value);
                    form.setFieldValue("unitId", "");
                  }}
                  options={propertyOptions}
                  disabled={isRecording || isLoadingProperties}
                  placeholder={
                    isLoadingProperties
                      ? "Loading properties..."
                      : "Select a property"
                  }
                  searchable
                />
              </FormField>
            </div>

            {showUnitField && (
              <div className="form-fields">
                <FormField error={{ msg: "", touched: false }}>
                  <FormLabel htmlFor="unitId" label="Unit" />
                  <Select
                    id="unitId"
                    name="unitId"
                    value={values.unitId ?? ""}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      form.setFieldValue("unitId", e.target.value)
                    }
                    options={unitOptions}
                    disabled={isRecording}
                    placeholder="Select a unit"
                  />
                </FormField>
              </div>
            )}

            <div className="form-fields">
              <FormField
                error={{
                  msg: (form.errors.tenantId as string) ?? "",
                  touched: form.isTouched("tenantId") || !!form.errors.tenantId,
                }}
              >
                <FormLabel htmlFor="tenantId" label="Tenant ID" required />
                <FormInput
                  type="text"
                  id="tenantId"
                  name="tenantId"
                  value={values.tenantId ?? ""}
                  onChange={(e) =>
                    form.setFieldValue("tenantId", e.target.value)
                  }
                  placeholder="Enter tenant user ID"
                  disabled={isRecording}
                  hasError={
                    (!!form.errors.tenantId && form.isTouched("tenantId")) ||
                    !!form.errors.tenantId
                  }
                />
                <small className="field-hint">
                  The tenant this payment is associated with
                </small>
              </FormField>
            </div>
          </>
        )}

        <div className="form-row-2">
          <FormField
            error={{
              msg: (form.errors.paymentType as string) ?? "",
              touched:
                form.isTouched("paymentType") || !!form.errors.paymentType,
            }}
          >
            <FormLabel
              htmlFor="paymentType"
              label={t("manual.paymentType")}
              required
            />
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
              label={t("manual.paymentMethod")}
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
            <FormLabel
              htmlFor="status"
              label={t("manual.paymentStatus")}
              required
            />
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
            <FormLabel
              htmlFor="paidAt"
              label={t("manual.paymentDate")}
              required
            />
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
              label={`${t("manual.baseAmount")} (${currencySymbol})`}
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
              label={`${t("manual.processingFee")} (${currencySymbol})`}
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
              <strong>{t("manual.totalAmount")}:</strong> {currencySymbol}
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
            <FormLabel
              htmlFor="description"
              label={t("create.notesOptional")}
            />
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
            <FormLabel htmlFor="receipt" label={t("manual.receiptOptional")} />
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
                  {receiptFile ? receiptFile.name : t("manual.uploadReceipt")}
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
              {isScanning
                ? "Scanning receipt with AI..."
                : "Upload receipt image or PDF (max 5MB) — AI will auto-fill fields"}
            </small>
          </FormField>
        </div>

        <div className="form-actions">
          <div className="btn-group">
            <Button
              type="button"
              label={tc("reset")}
              className="btn-default"
              onClick={handleReset}
              icon={<Icon name="bx-refresh" />}
              disabled={isRecording}
            />
            <Button
              type="submit"
              className="btn-success"
              label={
                isRecording ? t("manual.recording") : t("manual.recordManual")
              }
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
