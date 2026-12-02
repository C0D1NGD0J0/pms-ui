import { useState } from "react";
import { paymentService } from "@services/payment";
import { getApiErrorMessage } from "@utils/helpers";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type {
  InstantPayoutQuote,
  Weekday,
} from "@interfaces/payment.interface";

const PAYOUT_QUERY_KEYS = {
  balance: (cuid: string) => [`/payments/${cuid}/payout-account/balance`],
  history: (cuid: string, cursor?: string) => [
    `/payments/${cuid}/payout-account/history`,
    cursor,
  ],
  schedule: (cuid: string) => [`/payments/${cuid}/payout-account/schedule`],
};

// `enabled` is false for bank-payout (Paystack) accounts: these Stripe views don't apply
export function usePayoutBalance(cuid: string, enabled = true) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: PAYOUT_QUERY_KEYS.balance(cuid),
    queryFn: () => paymentService.getPayoutBalance(cuid),
    enabled: !!cuid && enabled,
    staleTime: 60 * 1000, // 1 minute
    throwOnError: false,
  });

  const balance = (data as any)?.data ?? null;

  const available = balance?.available?.[0]?.amount ?? 0;
  const pending = balance?.pending?.[0]?.amount ?? 0;
  const currency = balance?.available?.[0]?.currency?.toUpperCase() ?? "USD";
  const instant: InstantPayoutQuote | null = balance?.instant ?? null;

  return { available, pending, currency, instant, isLoading, error, refetch };
}

export function useInstantPayout(cuid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { mutate: requestInstantPayout, isPending } = useMutation({
    mutationFn: () => paymentService.requestInstantPayout(cuid),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: PAYOUT_QUERY_KEYS.balance(cuid),
        }),
        queryClient.invalidateQueries({
          queryKey: [`/payments/${cuid}/payout-account/history`],
        }),
      ]);
      openNotification(
        "success",
        "Instant Payout Requested",
        (result as any)?.message ?? "Funds usually arrive within 30 minutes."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Instant Payout Failed",
        getApiErrorMessage(error, "Failed to request instant payout.")
      );
    },
  });

  return { requestInstantPayout, isPending };
}

export function usePayoutHistory(cuid: string, enabled = true) {
  const [cursor, setCursor] = useState<string | undefined>(undefined);

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: PAYOUT_QUERY_KEYS.history(cuid, cursor),
    queryFn: () => paymentService.getPayoutHistory(cuid, { limit: 20, cursor }),
    enabled: !!cuid && enabled,
    throwOnError: false,
  });

  const result = (data as any)?.data ?? null;
  const payouts = result?.payouts ?? [];
  const hasMore = result?.hasMore ?? false;
  const nextCursor = result?.nextCursor;

  const loadMore = () => {
    if (hasMore && nextCursor) {
      setCursor(nextCursor);
    }
  };

  const reset = () => setCursor(undefined);

  return {
    payouts,
    hasMore,
    isLoading: isLoading || (isFetching && payouts.length === 0),
    error,
    loadMore,
    reset,
    refetch,
  };
}

export function usePayoutSchedule(cuid: string, enabled = true) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: PAYOUT_QUERY_KEYS.schedule(cuid),
    queryFn: () => paymentService.getPayoutSchedule(cuid),
    enabled: !!cuid && enabled,
    staleTime: 5 * 60 * 1000,
    throwOnError: false,
  });

  const schedule = (data as any)?.data ?? null;

  const { mutate: saveSchedule, isPending: isSaving } = useMutation({
    mutationFn: (weeklyAnchor: Weekday) =>
      paymentService.updatePayoutSchedule(cuid, {
        interval: "weekly",
        weeklyAnchor,
      }),
    onSuccess: async () => {
      await queryClient.refetchQueries({
        queryKey: PAYOUT_QUERY_KEYS.schedule(cuid),
      });
      openNotification(
        "success",
        "Schedule Updated",
        "Payout schedule has been saved."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Update Failed",
        getApiErrorMessage(error, "Failed to update payout schedule.")
      );
    },
  });

  return { schedule, isLoading, isSaving, error, saveSchedule, refetch };
}
