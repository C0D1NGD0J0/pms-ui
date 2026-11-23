import { useForm } from "@mantine/form";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { getApiErrorMessage } from "@utils/helpers";
import { formatCurrency } from "@utils/currencyMapper";
import { calculateDaysLate } from "@utils/leaseHelpers";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { SelectOptionGroup } from "@components/FormElements";
import { PaymentRecordType } from "@interfaces/payment.interface";
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { PAYMENT_QUERY_KEYS, LEASE_QUERY_KEYS } from "@utils/constants";
import { useInfiniteSelectOptions } from "@hooks/useInfiniteSelectOptions";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  startOfToday,
  addMonths,
  getMonth,
  parseISO,
  getYear,
  isAfter,
  setDate,
  format,
  max,
} from "date-fns";
import {
  defaultCreatePaymentValues,
  CreatePaymentFormValues,
  createPaymentSchema,
} from "@validations/payment.validations";

// ── Template definition ───────────────────────────────────────────────────────

export type PaymentTemplate =
  | "first_month"
  | "monthly_rent"
  | "last_month"
  | "maintenance"
  | "late_fee";

export const TEMPLATE_OPTIONS: { label: string; value: PaymentTemplate }[] = [
  {
    label: "First Month Bundle (rent + fees + deposits)",
    value: "first_month",
  },
  { label: "Monthly Rent + Fees", value: "monthly_rent" },
  { label: "Last Month (Pro-rated)", value: "last_month" },
  { label: "Maintenance Charge", value: "maintenance" },
  { label: "Late Fee", value: "late_fee" },
];

const RENT_TEMPLATES: PaymentTemplate[] = [
  "first_month",
  "monthly_rent",
  "last_month",
];

/**
 * Yearly leases are billed once per lease-year, keyed by the start-date anniversary month.
 * A due date before this year's anniversary belongs to the lease-year that started last year.
 */
export const annualRentPeriodFor = (
  leaseStart: Date | string,
  dueDate: Date
) => {
  // Each date is read the way it's stored: the lease start is a date-only value kept as UTC
  // midnight (UTC getters give the stored day), while dueDate comes from parseISO("YYYY-MM-DD"),
  // which is local midnight (local getters give the picked day).
  const start = new Date(leaseStart);
  const startMonth = start.getUTCMonth();
  const beforeAnniversary =
    getMonth(dueDate) < startMonth ||
    (getMonth(dueDate) === startMonth &&
      dueDate.getDate() < start.getUTCDate());
  return {
    month: startMonth + 1,
    year: getYear(dueDate) - (beforeAnniversary ? 1 : 0),
  };
};

const TEMPLATE_TO_PAYMENT_TYPE: Record<PaymentTemplate, PaymentRecordType> = {
  first_month: PaymentRecordType.RENT,
  monthly_rent: PaymentRecordType.RENT,
  last_month: PaymentRecordType.RENT,
  maintenance: PaymentRecordType.MAINTENANCE,
  late_fee: PaymentRecordType.LATE_FEE,
};

// ── Fee preview types ─────────────────────────────────────────────────────────

export interface FeeLineItem {
  label: string;
  amount: number;
}

export interface FeePreview {
  items: FeeLineItem[];
  total: number;
  currency: string;
  isProrated: boolean;
  isLastMonth: boolean;
  note?: string;
}

function defaultDueDateForTemplate(
  template: PaymentTemplate,
  rentDueDay: number,
  startDate: string,
  endDate: string
): string {
  const today = startOfToday();

  switch (template) {
    case "first_month": {
      const start = parseISO(startDate);
      return format(max([start, today]), "yyyy-MM-dd");
    }
    case "monthly_rent": {
      let next = setDate(today, rentDueDay);
      if (!isAfter(next, today)) next = addMonths(next, 1);
      return format(next, "yyyy-MM-dd");
    }
    case "last_month":
      return String(endDate).slice(0, 10);
    default:
      return "";
  }
}

export const useCreatePaymentTab = (
  cuid: string,
  options?: { onSuccess?: () => void }
) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { onSuccess: onSuccessCallback } = options ?? {};

  const form = useForm<CreatePaymentFormValues>({
    validate: zod4Resolver(createPaymentSchema),
    initialValues: { ...defaultCreatePaymentValues },
    validateInputOnBlur: true,
  });

  const template = form.values.template as PaymentTemplate;
  const selectedValue = form.values.selectedValue;
  const dueDate = form.values.dueDate;
  const daysLate = form.values.daysLate ?? "";
  const notes = form.values.notes ?? "";
  const notifyByEmail = form.values.notifyByEmail ?? false;

  const paymentType = TEMPLATE_TO_PAYMENT_TYPE[template];
  const selectedLuid = useMemo(() => {
    if (!selectedValue.startsWith("lease:")) return "";
    return selectedValue.split(":")[1] ?? "";
  }, [selectedValue]);

  // ── Queries ──────────────────────────────────────────────────────────────

  const mapLeaseToOption = useCallback(
    (lease: any) => ({
      label: `${lease.tenant?.fullName || "Unknown"} — ${lease.propertyAddress || "Unknown Property"}${lease.unitNumber ? ` · Unit ${lease.unitNumber}` : ""}`,
      value: `lease:${lease.luid}`,
    }),
    []
  );

  const {
    allItems: leases,
    groupedOptions: leaseGroupedOptions,
    isLoading: isLoadingLeases,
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
    enabled: !!cuid,
  });

  const groupedOptions: SelectOptionGroup[] = leaseGroupedOptions;

  const { data: leaseDetail, isFetching: isLoadingDetail } = useQuery({
    queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, selectedLuid),
    queryFn: () => leaseService.getLeaseByLuid(cuid, selectedLuid),
    enabled: !!selectedLuid,
    staleTime: 2 * 60 * 1000,
  });

  // Stable ref for lease fields used by template-change effects below.
  // Updated whenever leaseDetail loads — lets the effects depend only on
  // [template] so user edits are never silently overwritten on query refetch.
  const leaseFeesRef = useRef<{
    rentDueDay: number;
    startDate: string;
    endDate: string;
  } | null>(null);

  // Pattern A + initial due-date seed: runs once when leaseDetail first loads.
  // Sets template to "first_month" if no payments have been made, and seeds
  // dueDate from the computed default for the resolved template.
  useEffect(() => {
    if (!leaseDetail) return;

    const fees = leaseDetail.lease?.fees;
    const duration = leaseDetail.lease?.duration;
    if (!fees || !duration) return;

    // Keep the ref current so template-change effects below have stable data.
    leaseFeesRef.current = {
      rentDueDay: fees.rentDueDay,
      startDate: String(duration.startDate),
      endDate: String(duration.endDate),
    };

    const financialSummary = leaseDetail.financialSummary;
    const resolvedTemplate =
      financialSummary && financialSummary.totalPaid === 0
        ? "first_month"
        : (form.values.template as PaymentTemplate);

    const updates: Partial<CreatePaymentFormValues> = {};

    // Pattern A — auto-select template for first payment
    if (financialSummary && financialSummary.totalPaid === 0) {
      updates.template = "first_month";
    }

    // Seed dueDate once from the resolved template
    const auto = defaultDueDateForTemplate(
      resolvedTemplate,
      fees.rentDueDay,
      String(duration.startDate),
      String(duration.endDate)
    );
    if (auto) updates.dueDate = auto;

    if (Object.keys(updates).length > 0) {
      form.setValues(updates);
    }
  }, [leaseDetail]);

  // Pattern B — recompute dueDate when the user changes the template dropdown.
  // Scoped to [template] only; leaseDetail changes do NOT re-run this so
  // user edits to dueDate survive query refetches.
  useEffect(() => {
    const ref = leaseFeesRef.current;
    if (!ref) return;
    const auto = defaultDueDateForTemplate(
      template,
      ref.rentDueDay,
      ref.startDate,
      ref.endDate
    );
    if (auto) form.setFieldValue("dueDate", auto);
  }, [template]);

  // ── Fee preview ──────────────────────────────────────────────────────────

  const feePreview = useMemo((): FeePreview | null => {
    if (!leaseDetail) return null;
    const lease = leaseDetail.lease;
    const financialSummary = leaseDetail.financialSummary;
    if (!lease || !financialSummary) return null;
    const fees = lease.fees;
    const currency = fees.currency;

    // Yearly leases: one charge for the lease-year (rent, plus pet and management fees × 12)
    if (
      fees.paymentFrequency === "annual" &&
      RENT_TEMPLATES.includes(template)
    ) {
      const items: FeeLineItem[] = [
        { label: "Yearly Rent", amount: fees.annualRentAmount ?? 0 },
      ];
      if (
        financialSummary.managementFeeRaw &&
        financialSummary.managementFeeRaw > 0
      ) {
        items.push({
          label: "Management Fee (12 months)",
          amount: financialSummary.managementFeeRaw * 12,
        });
      }
      if (financialSummary.petFeeRaw && financialSummary.petFeeRaw > 0) {
        items.push({
          label: "Pet Fee (12 months)",
          amount: financialSummary.petFeeRaw * 12,
        });
      }
      return {
        items,
        total: items.reduce((s, i) => s + i.amount, 0),
        currency,
        isProrated: false,
        isLastMonth: false,
        note: "This lease is paid yearly. A shorter last lease-year is charged by month.",
      };
    }

    switch (template) {
      case "first_month": {
        const days = financialSummary.proRatedDays ?? "?";
        const daysInMonth = financialSummary.proRatedDaysInMonth ?? "?";
        const isProrated = !financialSummary.isFirstMonthFullMonth;
        const items: FeeLineItem[] = [];

        items.push(
          isProrated
            ? {
                label: `Pro-rated Rent (${days} of ${daysInMonth} days)`,
                amount:
                  financialSummary.proRatedFirstMonthAmount ?? fees.rentAmount,
              }
            : { label: "Monthly Rent", amount: fees.rentAmount }
        );

        if (
          financialSummary.managementFeeRaw &&
          financialSummary.managementFeeRaw > 0
        ) {
          items.push(
            isProrated
              ? {
                  label: `Pro-rated Management Fee (${days} of ${daysInMonth} days)`,
                  amount:
                    financialSummary.proRatedManagementFeeAmount ??
                    financialSummary.managementFeeRaw,
                }
              : {
                  label: "Management Fee",
                  amount: financialSummary.managementFeeRaw,
                }
          );
        }

        if (fees.securityDeposit > 0) {
          items.push({
            label: "Security Deposit",
            amount: fees.securityDeposit,
          });
        }
        if (
          financialSummary.petDepositRaw &&
          financialSummary.petDepositRaw > 0
        ) {
          items.push({
            label: "Pet Deposit",
            amount: financialSummary.petDepositRaw,
          });
        }
        if (financialSummary.petFeeRaw && financialSummary.petFeeRaw > 0) {
          items.push({
            label: "Pet Monthly Fee",
            amount: financialSummary.petFeeRaw,
          });
        }
        return {
          items,
          total: items.reduce((s, i) => s + i.amount, 0),
          currency,
          isProrated,
          isLastMonth: false,
          note: "All first-payment items are bundled into a single invoice automatically.",
        };
      }

      case "monthly_rent": {
        const items: FeeLineItem[] = [
          { label: "Monthly Rent", amount: fees.rentAmount },
        ];
        if (
          financialSummary.managementFeeRaw &&
          financialSummary.managementFeeRaw > 0
        ) {
          items.push({
            label: "Management Fee",
            amount: financialSummary.managementFeeRaw,
          });
        }
        if (financialSummary.petFeeRaw && financialSummary.petFeeRaw > 0) {
          items.push({
            label: "Pet Monthly Fee",
            amount: financialSummary.petFeeRaw,
          });
        }
        return {
          items,
          total: items.reduce((s, i) => s + i.amount, 0),
          currency,
          isProrated: false,
          isLastMonth: false,
        };
      }

      case "last_month": {
        const amount =
          financialSummary.proRatedLastMonthAmount ?? fees.rentAmount;
        const days = financialSummary.proRatedLastMonthDays;
        const daysInMonth = financialSummary.proRatedLastMonthDaysInMonth;
        const dailyRate = financialSummary.proRatedLastMonthDailyRate;
        return {
          items: [
            {
              label: `Pro-rated Rent (${days} of ${daysInMonth} days @ ${formatCurrency(dailyRate ?? 0, currency)}/day)`,
              amount,
            },
          ],
          total: amount,
          currency,
          isProrated: !financialSummary.isLastMonthFullMonth,
          isLastMonth: true,
          note: `Based on ${formatCurrency(fees.rentAmount, currency)}/mo ÷ ${daysInMonth} days × ${days} days occupied.`,
        };
      }

      case "late_fee": {
        const gracePeriod = financialSummary.lateFeeDays ?? 5;
        const days = Number(daysLate) || 0;

        if (days < gracePeriod) {
          return {
            items: [],
            total: 0,
            currency,
            isProrated: false,
            isLastMonth: false,
            note: `Late fee applies after ${gracePeriod} days. Currently ${days} day${days === 1 ? "" : "s"} — within the grace period.`,
          };
        }

        const lateFeeType = financialSummary.lateFeeType ?? "fixed";
        const fee =
          lateFeeType === "percentage"
            ? Math.round(
                ((financialSummary.rentAmountRaw ?? fees.rentAmount) *
                  (financialSummary.lateFeePercentage ?? 0)) /
                  100
              )
            : (financialSummary.lateFeeAmount ?? 0);
        const label =
          lateFeeType === "percentage"
            ? `Late Fee (${financialSummary.lateFeePercentage}% – ${days} days late)`
            : `Late Fee (${days} days late)`;

        return {
          items: [{ label, amount: fee }],
          total: fee,
          currency,
          isProrated: false,
          isLastMonth: false,
          note: `Grace period: ${gracePeriod} days. The tenant is ${days} days past due.`,
        };
      }

      default:
        return null;
    }
  }, [leaseDetail, template, daysLate]);

  // ── Mutation ───────────────────────────────────────────────────────────────

  const { mutate: createPayment, isPending: isCreating } = useMutation({
    mutationFn: (data: any) => paymentService.createRentPayment(cuid, data),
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
        "Payment Request Created",
        "The payment request has been created and sent to the tenant."
      );
      form.reset();
      onSuccessCallback?.();
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Payment Request Failed",
        getApiErrorMessage(error, "Failed to create payment request.")
      );
    },
  });

  // ── Submit ─────────────────────────────────────────────────────────────────

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const validation = form.validate();
      if (validation.hasErrors) return;

      const values = form.values;
      const [, id] = values.selectedValue.split(":");
      const lease = leases.find((l: any) => l.luid === id);
      const parsedDue = parseISO(values.dueDate);

      const payload: any = {
        paymentType,
        leaseId: id,
        dueDate: parsedDue.toISOString(),
      };
      if (lease?.tenant?.uid) payload.tenantUid = lease.tenant.uid;

      if (
        paymentType === PaymentRecordType.RENT ||
        paymentType === PaymentRecordType.LATE_FEE
      ) {
        payload.period = {
          month: getMonth(parsedDue) + 1,
          year: getYear(parsedDue),
        };
      }
      const selectedLease = leaseDetail?.lease;
      if (
        paymentType === PaymentRecordType.RENT &&
        selectedLease?.fees?.paymentFrequency === "annual" &&
        selectedLease.duration?.startDate
      ) {
        payload.period = annualRentPeriodFor(
          selectedLease.duration.startDate,
          parsedDue
        );
      }
      const daysLateNum = Number(values.daysLate);
      if (daysLateNum > 0) payload.daysLate = daysLateNum;
      if (values.notes) payload.description = values.notes;
      if (values.notifyByEmail) payload.notifyByEmail = true;

      createPayment(payload);
    },
    [form, leases, leaseDetail, paymentType, createPayment]
  );

  // Pattern C — clear or auto-fill daysLate when the user changes the template.
  // Scoped to [template] only; reads rentDueDay from the stable ref so
  // leaseDetail refetches do not clobber user edits to this field.
  useEffect(() => {
    if (template !== "late_fee") {
      form.setFieldValue("daysLate", "");
      return;
    }
    const rentDueDay = leaseFeesRef.current?.rentDueDay;
    if (rentDueDay) {
      form.setFieldValue("daysLate", String(calculateDaysLate(rentDueDay)));
    }
  }, [template]);

  const isFirstPayment =
    !!leaseDetail?.financialSummary &&
    leaseDetail.financialSummary.totalPaid === 0;

  return {
    form,
    template,
    paymentType,
    dueDate,
    daysLate,
    notes,
    notifyByEmail,
    selectedValue,
    groupedOptions,
    isCreating,
    isLoadingDetail,
    isLoadingLeases,
    feePreview,
    leaseDetail,
    isFirstPayment,
    handleSubmit,
    hasMoreLeases,
    isLoadingMoreLeases,
    fetchNextLeases,
  };
};
