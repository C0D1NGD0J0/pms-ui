import { useForm } from "@mantine/form";
import { useAuth } from "@store/auth.store";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { propertyService } from "@services/property";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { zodResolver } from "mantine-form-zod-resolver";
import { getCurrencyInfo } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import { propertyUnitService } from "@services/propertyUnit";
import React, { ChangeEvent, useCallback, useState } from "react";
import { useInfiniteSelectOptions } from "@hooks/useInfiniteSelectOptions";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";
import {
  defaultRecordManualPaymentValues,
  RecordManualPaymentFormValues,
  recordManualPaymentSchema,
} from "@validations/payment.validations";

export type EntryMode = "lease" | "property";

export const useRecordPaymentForm = (
  cuid: string,
  options?: { onSuccess?: () => void }
) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { client } = useAuth();
  const { onSuccess: onSuccessCallback } = options ?? {};
  const currencySymbol = getCurrencyInfo(
    (client as any)?.settings?.currency || "USD"
  ).symbol;

  const form = useForm<RecordManualPaymentFormValues>({
    validate: zodResolver(recordManualPaymentSchema),
    initialValues: { ...defaultRecordManualPaymentValues },
    validateInputOnBlur: true,
  });

  // Receipt file is outside Mantine form since it's a File object (not serializable)
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  // Status dropdown — not in Zod schema since it has a sensible default
  const [status, setStatus] = useState<PaymentRecordStatus>(
    PaymentRecordStatus.PAID
  );
  // Entry mode: select from active leases or directly from properties
  const [entryMode, setEntryMode] = useState<EntryMode>("lease");

  // ── Lease mode data ─────────────────────────────────────────────────────

  const mapLeaseToOption = useCallback(
    (lease: any) => ({
      label: `${lease.tenant?.fullName || "Unknown"} — ${lease.propertyAddress || "Unknown Property"}${lease.unitNumber ? ` · Unit ${lease.unitNumber}` : ""}`,
      value: `lease:${lease.luid}`,
    }),
    []
  );

  const {
    allItems: leases,
    groupedOptions,
    hasMore: hasMoreLeases,
    isLoadingMore: isLoadingMoreLeases,
    fetchNextPage: fetchNextLeases,
  } = useInfiniteSelectOptions({
    queryKey: PAYMENT_QUERY_KEYS.getActiveLeases(cuid),
    queryFn: (page) =>
      leaseService.getFilteredLeases(cuid, {
        filter: { status: "active" },
        pagination: { page, limit: 25 },
      }),
    mapToOption: mapLeaseToOption,
    groupBy: () => "Active Leases",
    enabled: !!cuid && entryMode === "lease",
  });

  // ── Property mode data ──────────────────────────────────────────────────

  const selectedPropertyId = form.values.propertyId;

  const { data: propertiesData, isLoading: isLoadingProperties } = useQuery({
    queryKey: ["record-payment-properties", cuid],
    queryFn: async () => {
      const res = await propertyService.getClientProperties(cuid);
      return res?.items || [];
    },
    enabled: !!cuid && entryMode === "property",
    staleTime: 5 * 60 * 1000,
  });

  const { data: unitsData } = useQuery({
    queryKey: ["record-payment-units", cuid, selectedPropertyId],
    queryFn: async () => {
      const res = await propertyUnitService.getPropertyUnits(
        cuid,
        selectedPropertyId!
      );
      return res?.items || [];
    },
    enabled: !!cuid && !!selectedPropertyId && entryMode === "property",
    staleTime: 5 * 60 * 1000,
  });

  const propertyOptions = (propertiesData ?? []).map((p: any) => ({
    value: p.pid,
    label: p.name,
  }));

  const selectedProperty = (propertiesData ?? []).find(
    (p: any) => p.pid === selectedPropertyId
  );

  const showUnitField =
    entryMode === "property" &&
    !!selectedPropertyId &&
    !!selectedProperty &&
    selectedProperty.maxAllowedUnits > 1;

  const unitOptions = (unitsData ?? []).map((u: any) => ({
    value: u.puid,
    label: u.unitNumber,
  }));

  const totalAmount =
    (form.values.baseAmount || 0) + (form.values.processingFee || 0);

  // ── Mode switching ──────────────────────────────────────────────────────

  const handleEntryModeChange = useCallback(
    (mode: EntryMode) => {
      setEntryMode(mode);
      // Clear mode-specific fields when switching
      form.setFieldValue("leaseOrTenant", "");
      form.setFieldValue("propertyId", "");
      form.setFieldValue("unitId", "");
      form.setFieldValue("tenantId", "");
    },
    [form]
  );

  // ── Mutation ──────────────────────────────────────────────────────────────

  const { mutate: recordPayment, isPending: isRecording } = useMutation({
    mutationFn: (formData: FormData) =>
      paymentService.recordManualPayment(cuid, formData),
    onSuccess: async () => {
      await Promise.all([
        queryClient.refetchQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
        }),
      ]);
      openNotification(
        "success",
        "Payment Recorded",
        "Manual payment has been recorded successfully."
      );
      form.reset();
      setReceiptFile(null);
      setStatus(PaymentRecordStatus.PAID);
      onSuccessCallback?.();
    },
    onError: (error: any) => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
      });
      openNotification(
        "error",
        "Payment Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to record payment. Please try again."
      );
    },
  });

  // ── Receipt scanning ─────────────────────────────────────────────────────

  /** Minimum confidence score (0–1) for auto-filling scanned receipt data. */
  const SCAN_CONFIDENCE_THRESHOLD = 0.3;

  const { mutate: scanReceipt, isPending: isScanning } = useMutation({
    mutationFn: (file: File) => paymentService.scanReceipt(cuid, file),
    onSuccess: (res: any) => {
      const extracted = res?.data?.extracted;
      if (!extracted || extracted.confidence < SCAN_CONFIDENCE_THRESHOLD)
        return;

      if (extracted.amountInCents) {
        form.setFieldValue("baseAmount", extracted.amountInCents / 100);
      }
      if (extracted.description) {
        form.setFieldValue("description", extracted.description);
      }
      if (extracted.invoiceDate) {
        form.setFieldValue("paidAt", extracted.invoiceDate);
      }
      openNotification(
        "success",
        "Receipt Scanned",
        `Extracted ${extracted.vendorName ? `from ${extracted.vendorName} — ` : ""}$${(extracted.amountInCents / 100).toFixed(2)} (${Math.round(extracted.confidence * 100)}% confidence)`
      );
    },
    onError: () => {
      openNotification(
        "warning",
        "Scan Unavailable",
        "Receipt could not be scanned. Please fill in the details manually."
      );
    },
  });

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.[0]) {
        const file = e.target.files[0];
        setReceiptFile(file);
        scanReceipt(file);
      }
    },
    [scanReceipt]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const validation = form.validate();
      if (validation.hasErrors) return;

      const values = form.values;
      const formData = new FormData();

      if (entryMode === "lease") {
        const [, id] = (values.leaseOrTenant || "").split(":");
        formData.append("leaseId", id);
        const lease = leases.find((l: any) => l.luid === id);
        if (lease?.tenant?.id) {
          formData.append("tenantId", lease.tenant.id);
        }
      } else {
        // Property mode
        if (values.propertyId) {
          formData.append("propertyId", values.propertyId);
        }
        if (values.unitId) {
          formData.append("unitId", values.unitId);
        }
        if (values.tenantId) {
          formData.append("tenantId", values.tenantId);
        }
      }

      formData.append("paymentType", values.paymentType);
      formData.append("paymentMethod", values.paymentMethod);
      formData.append("status", status);
      formData.append(
        "baseAmount",
        Math.round(values.baseAmount * 100).toString()
      );
      if (values.processingFee) {
        formData.append(
          "processingFee",
          Math.round(values.processingFee * 100).toString()
        );
      }
      formData.append("paidAt", new Date(values.paidAt).toISOString());

      if (values.paymentType === PaymentRecordType.RENT && values.paidAt) {
        const paymentDate = new Date(values.paidAt);
        formData.append(
          "period[month]",
          (paymentDate.getMonth() + 1).toString()
        );
        formData.append("period[year]", paymentDate.getFullYear().toString());
      }

      if (values.description)
        formData.append("description", values.description);
      if (receiptFile) formData.append("receipt.file", receiptFile);

      recordPayment(formData);
    },
    [form, leases, status, receiptFile, recordPayment, entryMode]
  );

  const handleReset = useCallback(() => {
    form.reset();
    setReceiptFile(null);
    setStatus(PaymentRecordStatus.PAID);
  }, [form]);

  return {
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
  };
};
