import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/payment";

const PAYOUT_QUERY_KEYS = {
  balance: (cuid: string) => [`/payments/${cuid}/payout-account/balance`],
  history: (cuid: string, cursor?: string) => [
    `/payments/${cuid}/payout-account/history`,
    cursor,
  ],
};

export function usePayoutBalance(cuid: string) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: PAYOUT_QUERY_KEYS.balance(cuid),
    queryFn: () => paymentService.getPayoutBalance(cuid),
    enabled: !!cuid,
    staleTime: 60 * 1000, // 1 minute
    throwOnError: false,
  });

  const balance = (data as any)?.data ?? null;

  const available = balance?.available?.[0]?.amount ?? 0;
  const pending = balance?.pending?.[0]?.amount ?? 0;
  const currency = balance?.available?.[0]?.currency?.toUpperCase() ?? "USD";

  return { available, pending, currency, isLoading, error, refetch };
}

export function usePayoutHistory(cuid: string) {
  const [cursor, setCursor] = useState<string | undefined>(undefined);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: PAYOUT_QUERY_KEYS.history(cuid, cursor),
    queryFn: () => paymentService.getPayoutHistory(cuid, { limit: 20, cursor }),
    enabled: !!cuid,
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

  return { payouts, hasMore, isLoading, error, loadMore, reset, refetch };
}
