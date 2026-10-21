"use client";

import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useCallback, useState, useMemo } from "react";
import { useTableFilter } from "@hooks/useTableFilter";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { EventTypes } from "@services/events/eventSystem";
import { useQueryClient, useMutation, useQueries } from "@tanstack/react-query";
import {
  PaymentRecordStatus,
  PaymentListResponse,
  PaymentListItem,
  PaymentStats,
} from "@interfaces/payment.interface";

export interface UsePaymentsListOptions {
  /** Scopes the query to a specific tenant by user uid (tenant portal, PM tenant page). */
  tenantUid?: string;
  /** Optional lease filter passed to the list endpoint. */
  luid?: string;
  /** Page size — defaults to 10. */
  limit?: number;
}

/**
 * Shared payments-list hook used by both the PM portal and the tenant portal.
 *
 * When `tenantUid` is supplied the list and stats queries are scoped to that
 * tenant, the raw-string query-key prefix changes to `tenant-payments` so
 * caches stay isolated, and `payCharge` / `payingPytuid` are active.
 *
 * When `tenantUid` is omitted the hook behaves like the old `usePayments` hook:
 * PM-scoped query keys, client-side search via `useTableFilter`, and the full
 * filter-options list.
 */
export function usePaymentsList(
  cuid: string,
  options: UsePaymentsListOptions = {}
) {
  const { tenantUid, luid, limit: limitOpt } = options;

  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();
  const [limit] = useState(limitOpt ?? 10);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>(
    tenantUid ? "" : "all"
  );
  const [pendingReview, setPendingReview] = useState(false);
  const [payingPytuid, setPayingPytuid] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // ─── Query filters ───────────────────────────────────────────────────────
  const filters = useMemo(() => {
    const f: Record<string, string | number | boolean | undefined> = {
      page,
      limit,
    };
    const effectiveStatus =
      statusFilter && statusFilter !== "all" ? statusFilter : undefined;
    if (effectiveStatus) f.status = effectiveStatus;
    if (tenantUid) f.tenantUid = tenantUid;
    if (luid) f.luid = luid;
    f.sortDirection = sortDirection;
    f.pendingReview = pendingReview || undefined;
    return f;
  }, [
    page,
    limit,
    statusFilter,
    tenantUid,
    luid,
    sortDirection,
    pendingReview,
  ]);

  // ─── Query keys ──────────────────────────────────────────────────────────
  // Tenant portal uses its own key namespace so PM and tenant caches don't
  // collide when both are mounted in the same browser session.
  const listKey = tenantUid
    ? ["tenant-payments", cuid, filters]
    : PAYMENT_QUERY_KEYS.getPayments(cuid, filters);

  const statsKey = tenantUid
    ? ["tenant-payment-stats", cuid, tenantUid]
    : PAYMENT_QUERY_KEYS.getPaymentStats(cuid);

  // ─── Parallel queries ────────────────────────────────────────────────────
  const [listQuery, statsQuery] = useQueries({
    queries: [
      {
        queryKey: listKey,
        queryFn: () => paymentService.listPayments(cuid, filters),
        enabled: !!cuid,
        // Override global refetchOnMount:false — payment data changes frequently
        // (PM creates payments, cron marks overdue, Stripe webhooks update status).
        // Without this, the cached list stays stale after navigation until an SSE
        // event triggers an explicit invalidation.
        refetchOnMount: true,
        throwOnError: false,
        meta: {
          onError: (err: unknown) =>
            console.error("[usePaymentsList] list query failed:", err),
        },
      },
      {
        queryKey: statsKey,
        queryFn: () => paymentService.getPaymentStats(cuid, tenantUid),
        enabled: !!cuid,
        // Override global refetchOnMount:false — the stats summary (pending/overdue
        // card values) must reflect new payments created by the PM since the last
        // visit. No SSE event fires when a PM first creates a PENDING payment, so
        // the only reliable way to get fresh values is to refetch on mount.
        refetchOnMount: true,
        throwOnError: false,
        meta: {
          onError: (err: unknown) =>
            console.error("[usePaymentsList] stats query failed:", err),
        },
      },
    ],
  });

  // ─── SSE invalidation ────────────────────────────────────────────────────
  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(() => {
      if (tenantUid) {
        queryClient.invalidateQueries({
          queryKey: ["tenant-payments", cuid],
        });
        queryClient.invalidateQueries({
          queryKey: ["tenant-payment-stats", cuid],
        });
      } else {
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        });
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
        });
      }
    }, [queryClient, cuid, tenantUid])
  );

  // ─── Derived data ────────────────────────────────────────────────────────
  const allPayments = useMemo<PaymentListItem[]>(
    () =>
      (listQuery.data as PaymentListResponse | undefined)?.data?.items ?? [],
    [listQuery.data]
  );

  // Show loading when: initial fetch OR background refetch with no cached data.
  const isLoadingPayments =
    listQuery.isLoading || (listQuery.isFetching && allPayments.length === 0);
  const isLoadingStats = statsQuery.isLoading;

  // ─── Client-side search (PM usage) ───────────────────────────────────────
  const {
    filteredData: payments,
    searchTerm,
    handleSearchChange,
    hasActiveFilter,
  } = useTableFilter({
    data: allPayments,
    searchFields: ["tenant.fullName", "property", "pytuid"],
  });

  const stats = useMemo<PaymentStats | null>(
    () =>
      (statsQuery.data as { data?: PaymentStats } | undefined)?.data ?? null,
    [statsQuery.data]
  );

  const rawPagination = useMemo(
    () =>
      (listQuery.data as PaymentListResponse | undefined)?.data?.pagination ??
      null,
    [listQuery.data]
  );

  const totalCount = rawPagination?.total ?? 0;

  // When client-side filter is active use filtered count, else backend total.
  const displayCount = hasActiveFilter ? payments.length : totalCount;

  // ─── Pagination object (PM style) ────────────────────────────────────────
  const pagination = useMemo(
    () => ({
      current: page,
      pageSize: limit,
      total: displayCount,
      onChange: hasActiveFilter
        ? undefined
        : (newPage: number) => setPage(newPage),
    }),
    [page, limit, displayCount, hasActiveFilter]
  );

  // ─── Filter options ───────────────────────────────────────────────────────
  const filterOptions = useMemo(
    () => [
      { label: "All Payments", value: "all" },
      { label: "Pending", value: PaymentRecordStatus.PENDING },
      { label: "Overdue", value: PaymentRecordStatus.OVERDUE },
      { label: "Paid", value: PaymentRecordStatus.PAID },
      { label: "Failed", value: PaymentRecordStatus.FAILED },
      { label: "Cancelled", value: PaymentRecordStatus.CANCELLED },
      { label: "Refunded", value: PaymentRecordStatus.REFUNDED },
      { label: "Pending Refund", value: PaymentRecordStatus.PENDING_REFUND },
    ],
    []
  );

  const handleFilterChange = useCallback((value: string) => {
    setStatusFilter(value);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handleSortDirectionChange = useCallback((direction: "asc" | "desc") => {
    setSortDirection(direction);
    setPage(1);
  }, []);

  // ─── payCharge (tenant portal only) ──────────────────────────────────────
  const payChargeMutation = useMutation({
    mutationFn: (pytuid: string) => paymentService.payCharge(cuid, pytuid),
    onSuccess: () => {
      setPayingPytuid(null);
      if (tenantUid) {
        queryClient.invalidateQueries({ queryKey: ["tenant-payments", cuid] });
        queryClient.invalidateQueries({
          queryKey: ["tenant-payment-stats", cuid],
        });
      } else {
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
        });
        queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
        });
      }
    },
    onError: (error: unknown) => {
      setPayingPytuid(null);
      const err = error as {
        response?: { status?: number; data?: { message?: string } };
        message?: string;
      };
      const isDisabled = err?.response?.status === 403;
      if (isDisabled) {
        openNotification(
          "error",
          "Payment Disabled",
          err?.response?.data?.message || "Payments are currently disabled."
        );
      } else {
        handleMutationError(error, "Failed to process payment.");
      }
    },
  });

  const payCharge = useCallback(
    (pytuid: string) => {
      setPayingPytuid(pytuid);
      payChargeMutation.mutate(pytuid);
    },

    [cuid, tenantUid]
  );

  return {
    // data
    payments,
    stats,
    totalCount,
    // loading
    isLoading: isLoadingPayments || isLoadingStats,
    isLoadingPayments,
    isLoadingStats,
    // pagination
    pagination,
    rawPagination,
    // filter / search
    filterOptions,
    searchTerm,
    statusFilter,
    sortDirection,
    pendingReview,
    setPendingReview,
    handleSearchChange,
    /** Alias used by PM portal */
    handleFilterChange,
    /** Alias used by tenant portal */
    handleStatusFilter: handleFilterChange,
    handlePageChange,
    handleSortDirectionChange,
    // tenant-portal extras
    payingPytuid,
    payCharge,
    // refetch
    refetch: listQuery.refetch,
  };
}
