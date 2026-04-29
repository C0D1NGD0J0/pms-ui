import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useCallback, useState, useMemo } from "react";
import { useTableFilter } from "@hooks/useTableFilter";
import { EventTypes } from "@services/events/eventSystem";
import { useQueryClient, useQueries } from "@tanstack/react-query";
import {
  PaymentRecordStatus,
  PaymentListResponse,
  PaymentListItem,
  PaymentStats,
} from "@interfaces/payment.interface";

export const usePayments = (cuid: string, options?: { limit?: number }) => {
  const queryClient = useQueryClient();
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
        queryFn: async () => await paymentService.listPayments(cuid, filters),
        enabled: !!cuid,
        throwOnError: false,
        meta: {
          onError: (err: unknown) =>
            console.error("[payments] list query failed:", err),
        },
      },
      {
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
        queryFn: async () => await paymentService.getPaymentStats(cuid),
        enabled: !!cuid,
        throwOnError: false,
        meta: {
          onError: (err: unknown) =>
            console.error("[payments] stats query failed:", err),
        },
      },
    ],
  });

  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid) });
      queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid) });
    }, [queryClient, cuid])
  );

  const paymentsData = paymentsQuery.data;
  const statsData = statsQuery.data;
  const isLoadingStats = statsQuery.isLoading;
  const refetch = paymentsQuery.refetch;

  const allPayments = useMemo<PaymentListItem[]>(
    () => (paymentsData as PaymentListResponse | undefined)?.data?.items || [],
    [paymentsData]
  );

  // Show loading when: initial fetch OR background refetch with no cached data.
  // The second condition prevents "No Payments Found" flashing while stale empty
  // cache is served after a tab switch (TabContainer mounts tabs lazily).
  const isLoadingPayments =
    paymentsQuery.isLoading ||
    (paymentsQuery.isFetching && allPayments.length === 0);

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
