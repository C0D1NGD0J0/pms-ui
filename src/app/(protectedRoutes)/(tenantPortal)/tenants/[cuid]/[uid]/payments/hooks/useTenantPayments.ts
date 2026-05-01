import { useEvent } from "@hooks/event/useEvent";
import { paymentService } from "@services/payment";
import { useCallback, useState, useMemo } from "react";
import { EventTypes } from "@services/events/eventSystem";
import { useQueryClient, useQueries } from "@tanstack/react-query";
import type {
  PaymentListResponse,
  PaymentListItem,
  PaymentStats,
} from "@interfaces/payment.interface";

export function useTenantPayments(cuid: string) {
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [payingPytuid, setPayingPytuid] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const filters = useMemo(
    () => ({
      status: statusFilter || undefined,
      page,
      limit: 10,
    }),
    [statusFilter, page]
  );

  const [listQuery, statsQuery] = useQueries({
    queries: [
      {
        queryKey: ["tenant-payments", cuid, filters],
        queryFn: () => paymentService.listPayments(cuid, filters),
        enabled: !!cuid,
        throwOnError: false,
      },
      {
        queryKey: ["tenant-payment-stats", cuid],
        queryFn: () => paymentService.getPaymentStats(cuid),
        enabled: !!cuid,
        throwOnError: false,
      },
    ],
  });

  const payments = useMemo<PaymentListItem[]>(
    () =>
      (listQuery.data as PaymentListResponse | undefined)?.data?.items ?? [],
    [listQuery.data]
  );

  const pagination = useMemo(
    () =>
      (listQuery.data as PaymentListResponse | undefined)?.data?.pagination ??
      null,
    [listQuery.data]
  );

  const stats = useMemo(
    () =>
      (statsQuery.data as { data?: PaymentStats } | undefined)?.data ?? null,
    [statsQuery.data]
  );

  useEvent(
    EventTypes.PAYMENT_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["tenant-payments", cuid] });
      queryClient.invalidateQueries({
        queryKey: ["tenant-payment-stats", cuid],
      });
    }, [queryClient, cuid])
  );

  const payCharge = useCallback(
    async (pytuid: string) => {
      setPayingPytuid(pytuid);
      try {
        await paymentService.payCharge(cuid, pytuid);
        queryClient.invalidateQueries({ queryKey: ["tenant-payments"] });
        queryClient.invalidateQueries({ queryKey: ["tenant-payment-stats"] });
        return { success: true, disabled: false };
      } catch (err: any) {
        const isDisabled = err?.response?.status === 403;
        const errorMessage: string | undefined = err?.response?.data?.message;
        return { success: false, disabled: isDisabled, errorMessage };
      } finally {
        setPayingPytuid(null);
      }
    },
    [cuid, queryClient]
  );

  return {
    payments,
    stats,
    pagination,
    isLoading:
      listQuery.isLoading ||
      statsQuery.isLoading ||
      (listQuery.isFetching && payments.length === 0),
    statusFilter,
    page,
    payingPytuid,
    payCharge,
    handleStatusFilter: (v: string) => {
      setStatusFilter(v);
      setPage(1);
    },
    handlePageChange: setPage,
  };
}
