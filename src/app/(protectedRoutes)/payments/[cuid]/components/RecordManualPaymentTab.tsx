"use client";

import { useAuth } from "@store/auth.store";
import { userService } from "@services/users";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { getCurrencyInfo } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import React, { ChangeEvent, useState, useMemo } from "react";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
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
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { client } = useAuth();
  const currencySymbol = getCurrencyInfo((client as any)?.settings?.currency || "USD").symbol;

  const [selectedValue, setSelectedValue] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentRecordType>(
    PaymentRecordType.RENT
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    PaymentMethod.CASH
  );
  const [status, setStatus] = useState<PaymentRecordStatus>(
    PaymentRecordStatus.PAID
  );
  const [baseAmount, setBaseAmount] = useState("");
  const [processingFee, setProcessingFee] = useState("0");
  const [paidAt, setPaidAt] = useState("");
  const [description, setDescription] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Fetch leases
  const { data: leasesData } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getActiveLeases(cuid),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, {
        filter: { status: "active" },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

  // Fetch tenants
  const { data: tenantsData } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getActiveTenants(cuid, { page: 1, limit: 100 }),
    queryFn: () =>
      userService.getTenants(cuid, {
        status: "active",
        page: 1,
        limit: 100,
      }),
    enabled: !!cuid,
  });

  const leases: any[] = Array.isArray(leasesData)
    ? leasesData
    : (leasesData as any)?.data || [];
  const tenants: any[] = Array.isArray(tenantsData)
    ? tenantsData
    : (tenantsData as any)?.data || [];

  const groupedOptions: SelectOptionGroup[] = useMemo(() => {
    const groups: SelectOptionGroup[] = [];
    if (leases.length > 0) {
      groups.push({
        label: "Active Leases",
        options: leases.map((lease: any) => ({
          label: `${lease.tenant?.fullName || lease.tenantName || "Unknown"} — ${lease.property?.name || "Unknown Property"}`,
          value: `lease:${lease.luid}`,
        })),
      });
    }
    if (tenants.length > 0) {
      groups.push({
        label: "Tenants",
        options: tenants.map((tenant: any) => ({
          label: tenant.fullName || `${tenant.firstName} ${tenant.lastName}`,
          value: `tenant:${tenant.uid}`,
        })),
      });
    }
    return groups;
  }, [leases, tenants]);

  const { mutate: recordPayment, isPending: isRecording } = useMutation({
    mutationFn: (formData: FormData) =>
      paymentService.recordManualPayment(cuid, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid) });
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid) });
      openNotification(
        "success",
        "Payment Recorded",
        "Manual payment has been recorded successfully."
      );
      handleReset();
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to record payment. Please try again.";
      openNotification("error", "Payment Failed", msg);
    },
  });

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!selectedValue) {
      newErrors.selectedValue = "Lease or tenant is required";
    }
    if (!paymentType) newErrors.paymentType = "Payment type is required";
    if (!paymentMethod) newErrors.paymentMethod = "Payment method is required";
    if (!status) newErrors.status = "Payment status is required";
    if (!baseAmount || Number(baseAmount) <= 0)
      newErrors.baseAmount = "Base amount must be greater than 0";
    if (processingFee && Number(processingFee) < 0)
      newErrors.processingFee = "Processing fee cannot be negative";
    if (!paidAt) newErrors.paidAt = "Payment date is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setReceiptFile(e.target.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    setTouched({
      selectedValue: true,
      paymentType: true,
      paymentMethod: true,
      status: true,
      baseAmount: true,
      processingFee: true,
      paidAt: true,
    });

    if (!validate()) return;

    const formData = new FormData();

    // Parse and add lease/tenant IDs
    const [type, id] = selectedValue.split(":");
    if (type === "lease") {
      formData.append("leaseId", id);
      const lease = leases.find((l) => l.luid === id);
      if (lease?.tenant?.uid) {
        formData.append("tenantId", lease.tenant.uid);
      }
    } else if (type === "tenant") {
      formData.append("tenantId", id);
    }

    formData.append("paymentType", paymentType);
    formData.append("paymentMethod", paymentMethod);
    formData.append("status", status);
    formData.append("baseAmount", (Number(baseAmount) * 100).toString()); // Convert to cents
    formData.append("processingFee", (Number(processingFee) * 100).toString()); // Convert to cents
    formData.append("paidAt", new Date(paidAt).toISOString());

    // Auto-derive period from paidAt for rent payments
    if (paymentType === PaymentRecordType.RENT && paidAt) {
      const paymentDate = new Date(paidAt);
      formData.append("period[month]", (paymentDate.getMonth() + 1).toString());
      formData.append("period[year]", paymentDate.getFullYear().toString());
    }

    if (description) {
      formData.append("description", description);
    }

    if (receiptFile) {
      formData.append("receipt.file", receiptFile);
    }

    recordPayment(formData);
  };

  const handleReset = () => {
    setSelectedValue("");
    setPaymentType(PaymentRecordType.RENT);
    setPaymentMethod(PaymentMethod.CASH);
    setStatus(PaymentRecordStatus.PAID);
    setBaseAmount("");
    setProcessingFee("0");
    setPaidAt("");
    setDescription("");
    setReceiptFile(null);
    setErrors({});
    setTouched({});
  };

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
        {/* Lease or Tenant Selection */}
        <div className="form-fields">
          <FormField
            error={{
              msg: errors.selectedValue || "",
              touched: touched.selectedValue || false,
            }}
          >
            <FormLabel
              htmlFor="leaseOrTenant"
              label="Lease or Tenant"
              required
            />
            <Select
              id="leaseOrTenant"
              name="leaseOrTenant"
              value={selectedValue}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                setSelectedValue(e.target.value);
                setTouched({ ...touched, selectedValue: true });
              }}
              grouped={true}
              groupedOptions={groupedOptions}
              searchable={true}
              options={[]}
              placeholder="Search leases or tenants..."
              disabled={isRecording}
            />
          </FormField>
        </div>

        {/* Payment Type & Method */}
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                setPaymentType(e.target.value as PaymentRecordType);
                setTouched({ ...touched, paymentType: true });
              }}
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
            <FormLabel
              htmlFor="paymentMethod"
              label="Payment Method"
              required
            />
            <Select
              id="paymentMethod"
              name="paymentMethod"
              value={paymentMethod}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                setPaymentMethod(e.target.value as PaymentMethod);
                setTouched({ ...touched, paymentMethod: true });
              }}
              options={PAYMENT_METHOD_OPTIONS}
              disabled={isRecording}
            />
          </FormField>
        </div>

        {/* Status & Payment Date */}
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                setStatus(e.target.value as PaymentRecordStatus);
                setTouched({ ...touched, status: true });
              }}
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
              onChange={(e) => {
                setPaidAt(e.target.value);
                setTouched({ ...touched, paidAt: true });
              }}
              disabled={isRecording}
              hasError={!!errors.paidAt && touched.paidAt}
            />
            <small className="field-hint">When payment was received</small>
          </FormField>
        </div>

        {/* Base Amount & Processing Fee */}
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
              onChange={(e) => {
                setBaseAmount(e.target.value);
                setTouched({ ...touched, baseAmount: true });
              }}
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
              onChange={(e) => {
                setProcessingFee(e.target.value);
                setTouched({ ...touched, processingFee: true });
              }}
              placeholder="0.00"
              step="0.01"
              min="0"
              disabled={isRecording}
              hasError={!!errors.processingFee && touched.processingFee}
            />
            <small className="field-hint">Platform or gateway fees</small>
          </FormField>
        </div>

        {/* Display total amount */}
        {baseAmount && (
          <div className="form-fields">
            <div className="payment-total">
              <strong>Total Amount:</strong> {currencySymbol}{(Number(baseAmount) + Number(processingFee || 0)).toFixed(2)}
            </div>
          </div>
        )}

        {/* Billing period auto-derived from payment date */}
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

        {/* Description */}
        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="description" label="Notes (Optional)" />
            <TextArea
              id="description"
              name="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Cash payment received at office"
              disabled={isRecording}
            />
          </FormField>
        </div>

        {/* Receipt Upload */}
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
                  onClick={() => setReceiptFile(null)}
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

        {/* Form Actions */}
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
                    isRecording
                      ? "bx bx-loader-alt bx-spin"
                      : "bx bx-check-circle"
                  }
                ></i>
              }
              disabled={isRecording}
            />
          </div>
        </div>
      </form>
    </div>
  );
};
