import { useState, useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useTableFilter } from "@hooks/useTableFilter";
import {
  PaymentRecordStatus,
  PaymentListResponse,
  PaymentListItem,
  PaymentStats,
} from "@interfaces/payment.interface";

import {
  MOCK_PAYMENT_LIST_RESPONSE,
  MOCK_PAYMENT_STATS,
} from "../_mock/mockPaymentData";

// Set to false to use real API data
const USE_MOCK = true;

export const usePayments = (cuid: string, options?: { limit?: number }) => {
  const [limit] = useState(options?.limit ?? 10);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const filters = useMemo(() => {
    const f: any = { page, limit };
    // Don't send searchTerm to backend - we'll filter client-side
    if (statusFilter && statusFilter !== "all") f.status = statusFilter;
    return f;
  }, [page, limit, statusFilter]);

  const [paymentsQuery, statsQuery] = useQueries({
    queries: [
      {
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid, filters),
        queryFn: USE_MOCK
          ? async () => MOCK_PAYMENT_LIST_RESPONSE
          : async () => await paymentService.listPayments(cuid, filters),
        enabled: USE_MOCK || !!cuid,
        throwOnError: false,
        meta: {
          onError: (err: unknown) =>
            console.error("[payments] list query failed:", err),
        },
      },
      {
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
        queryFn: USE_MOCK
          ? async () => ({ data: MOCK_PAYMENT_STATS })
          : async () => await paymentService.getPaymentStats(cuid),
        enabled: USE_MOCK || !!cuid,
        throwOnError: false,
        meta: {
          onError: (err: unknown) =>
            console.error("[payments] stats query failed:", err),
        },
      },
    ],
  });

  const paymentsData = paymentsQuery.data;
  const statsData = statsQuery.data;
  const isLoadingPayments = paymentsQuery.isLoading;
  const isLoadingStats = statsQuery.isLoading;
  const refetch = paymentsQuery.refetch;

  const allPayments = useMemo<PaymentListItem[]>(
    () => (paymentsData as PaymentListResponse | undefined)?.data?.items || [],
    [paymentsData]
  );

  // Use reusable table filter hook for client-side search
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
    () => (statsData as { data?: PaymentStats } | undefined)?.data || null,
    [statsData]
  );

  const totalCount = useMemo(
    () =>
      (paymentsData as PaymentListResponse | undefined)?.data?.pagination
        ?.total || 0,
    [paymentsData]
  );

  // When filtering client-side, use filtered count instead of backend total
  const displayCount = useMemo(
    () => (hasActiveFilter ? payments.length : totalCount),
    [hasActiveFilter, payments.length, totalCount]
  );

  const pagination = useMemo(
    () => ({
      current: page,
      pageSize: limit,
      total: displayCount,
      // Disable pagination when client-side filter is active
      onChange: hasActiveFilter
        ? undefined
        : (newPage: number) => setPage(newPage),
    }),
    [page, limit, displayCount, hasActiveFilter]
  );

  const filterOptions = useMemo(
    () => [
      { label: "All Payments", value: "all" },
      { label: "Pending", value: PaymentRecordStatus.PENDING },
      { label: "Overdue", value: PaymentRecordStatus.OVERDUE },
      { label: "Paid", value: PaymentRecordStatus.PAID },
      { label: "Failed", value: PaymentRecordStatus.FAILED },
      { label: "Cancelled", value: PaymentRecordStatus.CANCELLED },
      { label: "Refunded", value: PaymentRecordStatus.REFUNDED },
    ],
    []
  );

  const handleFilterChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleSortDirectionChange = (direction: "asc" | "desc") => {
    setSortDirection(direction);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  return {
    payments,
    stats,
    isLoading: isLoadingPayments || isLoadingStats,
    isLoadingPayments,
    isLoadingStats,
    pagination,
    filterOptions,
    searchTerm,
    statusFilter,
    sortDirection,
    totalCount,
    handleSearchChange,
    handleFilterChange,
    handleSortDirectionChange,
    handlePageChange,
    refetch,
  };
};
