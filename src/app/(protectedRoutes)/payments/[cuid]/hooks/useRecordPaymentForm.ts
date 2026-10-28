import { useForm } from "@mantine/form";
import { leaseService } from "@services/lease";
import { formatDate } from "@utils/dateFormatter";
import { paymentService } from "@services/payment";
import { propertyService } from "@services/property";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useTranslations, useLocale } from "next-intl";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { propertyUnitService } from "@services/propertyUnit";
import { getManualPaymentError } from "@utils/paymentHelpers";
import React, { ChangeEvent, useCallback, useState, useMemo } from "react";
import { useInfiniteSelectOptions } from "@hooks/useInfiniteSelectOptions";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  centsToDollarAmount,
  getCurrencyInfo,
  formatCurrency,
  centsToDollars,
  dollarsToCents,
} from "@utils/currencyMapper";
/** Minimum confidence score (0–1) for auto-filling scanned receipt data. */
const SCAN_CONFIDENCE_THRESHOLD = 0.3;

import {
  defaultRecordManualPaymentValues,
  RecordManualPaymentFormValues,
  recordManualPaymentSchema,
} from "@validations/payment.validations";
import {
  OPEN_CHARGE_STATUSES,
  PaymentRecordStatus,
  ManualEntryOutcome,
  PaymentRecordType,
  PaymentListItem,
} from "@interfaces/payment.interface";

export type EntryMode = "lease" | "property";

export const formatChargePeriod = (
  period?: { month: number; year: number },
  locale = "en-US"
): string | null =>
  period
    ? new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
      }).format(new Date(period.year, period.month - 1, 1))
    : null;

// Keys under the `common.status` namespace
const STATUS_LABEL_KEY: Partial<Record<PaymentRecordStatus, string>> = {
  [PaymentRecordStatus.PENDING]: "pending",
  [PaymentRecordStatus.OVERDUE]: "overdue",
  [PaymentRecordStatus.FAILED]: "failed",
};

type Translate = (key: string, values?: Record<string, string>) => string;

const getChargeOptionLabel = (
  charge: PaymentListItem,
  currency: string,
  { t, tStatus, locale }: { t: Translate; tStatus: Translate; locale: string }
) => {
  const statusKey = STATUS_LABEL_KEY[charge.status];
  return [
    formatChargePeriod(charge.period, locale) ||
      (charge.dueDate
        ? t("manual.chargeDue", {
            date: formatDate(charge.dueDate, { displayFormat: "shortMonth" }),
          })
        : null),
    formatCurrency(charge.baseAmount, charge.currency || currency),
    statusKey ? tStatus(statusKey) : charge.status,
  ]
    .filter(Boolean)
    .join(" · ");
};

export const useRecordPaymentForm = (
  cuid: string,
  options?: { onSuccess?: () => void }
) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const t = useTranslations("payments");
  const tStatus = useTranslations("common.status");
  const locale = useLocale();
  const { onSuccess: onSuccessCallback } = options ?? {};

  const form = useForm<RecordManualPaymentFormValues>({
    validate: zod4Resolver(recordManualPaymentSchema),
    initialValues: { ...defaultRecordManualPaymentValues },
    validateInputOnBlur: true,
  });

  // Receipt file is outside Mantine form since it's a File object (not serializable)
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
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

  // ── Open charges for the selected lease ────────────────────────────────
  // A manual payment settles an existing PENDING/OVERDUE/FAILED charge instead of creating a
  // duplicate; the API rejects the entry when it can't tell which charge is being paid.
  const selectedLuid =
    entryMode === "lease"
      ? (form.values.leaseOrTenant || "").split(":")[1] || ""
      : "";

  const { data: openChargesData, isLoading: isLoadingOpenCharges } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, {
      luid: selectedLuid,
      status: OPEN_CHARGE_STATUSES.join(","),
      purpose: "manual-entry-open-charges",
    }),
    queryFn: async () => {
      const res = await paymentService.listPayments(cuid, {
        luid: selectedLuid,
        status: OPEN_CHARGE_STATUSES.join(","),
        limit: 50,
      });
      return res?.data?.items ?? [];
    },
    enabled: !!cuid && !!selectedLuid,
  });

  // The charge must be the same payment type as the entry
  const openCharges = useMemo(
    () =>
      (openChargesData ?? []).filter(
        (charge) => charge.paymentType === form.values.paymentType
      ),
    [openChargesData, form.values.paymentType]
  );

  // The lease's currency (= its property's = the account's) — the logged-in user
  // data doesn't carry the account currency
  const selectedLease = leases.find(
    (lease: any) => lease.luid === selectedLuid
  );
  const leaseCurrency: string =
    (selectedLease as any)?.currency || openCharges[0]?.currency || "USD";

  const chargeOptions = useMemo(
    () =>
      openCharges.map((charge) => ({
        value: charge.pytuid,
        label: getChargeOptionLabel(charge, leaseCurrency, {
          t,
          tStatus,
          locale,
        }),
      })),
    [openCharges, leaseCurrency, t, tStatus, locale]
  );

  const selectedCharge = openCharges.find(
    (charge) => charge.pytuid === form.values.pytuid
  );

  const handleChargeChange = useCallback(
    (pytuid: string) => {
      form.setFieldValue("pytuid", pytuid);
      const charge = openCharges.find((c) => c.pytuid === pytuid);
      // The amount must match the charge exactly — partial manual payments are rejected
      if (charge)
        form.setFieldValue(
          "baseAmount",
          centsToDollarAmount(charge.baseAmount)
        );
    },
    [form, openCharges]
  );

  const handleLeaseChange = useCallback(
    (value: string) => {
      form.setFieldValue("leaseOrTenant", value);
      form.setFieldValue("pytuid", "");
    },
    [form]
  );

  const handlePaymentTypeChange = useCallback(
    (paymentType: PaymentRecordType) => {
      form.setFieldValue("paymentType", paymentType);
      form.setFieldValue("pytuid", "");
    },
    [form]
  );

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

  // Symbol for the amount field: whatever is being paid sets the currency
  const entryCurrency: string =
    selectedCharge?.currency ||
    (entryMode === "property"
      ? (selectedProperty as any)?.fees?.currency
      : leaseCurrency) ||
    "USD";
  const currencySymbol = getCurrencyInfo(entryCurrency).symbol;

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
      form.setFieldValue("tenantUid", "");
      form.setFieldValue("pytuid", "");
    },
    [form]
  );

  const { mutate: recordPayment, isPending: isRecording } = useMutation({
    mutationFn: (formData: FormData) =>
      paymentService.recordManualPayment(cuid, formData),
    onSuccess: async (res) => {
      const outcome: ManualEntryOutcome | undefined =
        res?.data?.manualEntryOutcome;
      await Promise.all([
        queryClient.refetchQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        }),
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
        }),
      ]);
      if (outcome === "settled") {
        openNotification(
          "success",
          t("notifications.chargeSettledTitle"),
          t("notifications.chargeSettledMessage")
        );
      } else {
        openNotification(
          "success",
          t("notifications.paymentRecordedTitle"),
          t("notifications.paymentRecordedMessage")
        );
      }
      form.reset();
      setReceiptFile(null);
      onSuccessCallback?.();
    },
    onError: (error: any) => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
      });
      const { field, messageKey, apiMessage } = getManualPaymentError(error);
      const message = messageKey
        ? t(messageKey)
        : (apiMessage ?? t("manualErrors.generic"));
      if (field) form.setFieldError(field, message);
      openNotification(
        "error",
        t("notifications.paymentNotRecordedTitle"),
        message
      );
    },
  });

  // ── Receipt scanning ─────────────────────────────────────────────────────
  const { mutate: scanReceipt, isPending: isScanning } = useMutation({
    mutationFn: (file: File) => paymentService.scanReceipt(cuid, file),
    onSuccess: (res: any) => {
      const extracted = res?.data?.extracted;
      if (!extracted || extracted.confidence < SCAN_CONFIDENCE_THRESHOLD)
        return;

      if (extracted.amountInCents) {
        form.setFieldValue(
          "baseAmount",
          centsToDollarAmount(extracted.amountInCents)
        );
      }
      if (extracted.description) {
        form.setFieldValue("description", extracted.description);
      }
      if (extracted.invoiceDate) {
        form.setFieldValue("paidAt", extracted.invoiceDate);
      }
      openNotification(
        "success",
        t("notifications.receiptScannedTitle"),
        t(
          extracted.vendorName
            ? "notifications.receiptScannedFromVendorMessage"
            : "notifications.receiptScannedMessage",
          {
            vendor: extracted.vendorName ?? "",
            amount: centsToDollars(extracted.amountInCents),
            confidence: Math.round(extracted.confidence * 100),
          }
        )
      );
    },
    onError: () => {
      openNotification(
        "warning",
        t("notifications.scanUnavailableTitle"),
        t("notifications.scanUnavailableMessage")
      );
    },
  });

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
        if (lease?.tenant?.uid) {
          formData.append("tenantUid", lease.tenant.uid);
        }
      } else {
        // Property mode
        if (values.propertyId) {
          formData.append("propertyId", values.propertyId);
        }
        if (values.unitId) {
          formData.append("unitId", values.unitId);
        }
        if (values.tenantUid) {
          formData.append("tenantUid", values.tenantUid);
        }
      }

      formData.append("paymentType", values.paymentType);
      formData.append("paymentMethod", values.paymentMethod);
      // A manual entry records money already received — it can only be saved as paid
      formData.append("status", PaymentRecordStatus.PAID);
      if (entryMode === "lease" && selectedCharge) {
        formData.append("pytuid", selectedCharge.pytuid);
        if (selectedCharge.maintenanceRequestUid) {
          formData.append("mruid", selectedCharge.maintenanceRequestUid);
        }
      }
      formData.append(
        "baseAmount",
        dollarsToCents(values.baseAmount).toString()
      );
      if (values.processingFee) {
        formData.append(
          "processingFee",
          dollarsToCents(values.processingFee).toString()
        );
      }
      formData.append("paidAt", new Date(values.paidAt).toISOString());

      // A chosen charge carries its own period; otherwise rent is billed to the payment month
      const chargePeriod = selectedCharge?.period;
      if (chargePeriod) {
        formData.append("period[month]", chargePeriod.month.toString());
        formData.append("period[year]", chargePeriod.year.toString());
      } else if (
        !selectedCharge &&
        values.paymentType === PaymentRecordType.RENT &&
        values.paidAt
      ) {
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
    [form, leases, selectedCharge, receiptFile, recordPayment, entryMode]
  );

  const handleReset = useCallback(() => {
    form.reset();
    setReceiptFile(null);
  }, [form]);

  return {
    form,
    entryMode,
    chargeOptions,
    selectedCharge,
    isLoadingOpenCharges: !!selectedLuid && isLoadingOpenCharges,
    hasSelectedLease: !!selectedLuid,
    handleChargeChange,
    handleLeaseChange,
    handlePaymentTypeChange,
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
