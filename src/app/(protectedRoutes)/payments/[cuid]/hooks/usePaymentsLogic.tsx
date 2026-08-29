"use client";

import { TourId } from "@src/tours";
import { useMemo, use } from "react";
import { useTour } from "@hooks/useTour";
import { useAuth } from "@store/auth.store";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/payment";
import { expenseService } from "@services/expense";
import { startOfMonth, endOfMonth } from "date-fns";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

interface PaymentsLogicParams {
  params: Promise<{ cuid: string }>;
}

export function usePaymentsLogic({ params }: PaymentsLogicParams) {
  const { cuid } = use(params);
  const { client } = useAuth();
  const permission = useUnifiedPermissions();

  const { data: statsData, isLoading } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
    queryFn: async () => await paymentService.getPaymentStats(cuid),
    enabled: !!cuid,
    throwOnError: false,
  });

  // Full current month — startOfMonth to endOfMonth so the range is stable
  // across midnight and the query key doesn't churn.
  const monthRange = useMemo(() => {
    const now = new Date();
    return {
      from: startOfMonth(now).toISOString(),
      to: endOfMonth(now).toISOString(),
    };
  }, []);

  const { data: pnlData } = useQuery({
    queryKey: ["pnl-summary", cuid, monthRange.from, monthRange.to],
    queryFn: () =>
      expenseService.getPnLSummary(cuid, monthRange.from, monthRange.to),
    enabled: !!cuid,
    staleTime: 60_000,
    throwOnError: false,
  });

  const monthExpenses = pnlData?.data?.byCurrency?.[0]?.expenses?.total ?? null;

  const stats = (statsData as any)?.data || null;
  const currency = (client as any)?.settings?.currency || "USD";

  useTour(TourId.PAYMENTS, { waitForSelector: ".settings-sidebar" });

  return {
    cuid,
    stats,
    currency,
    isLoading,
    permission,
    monthExpenses,
  };
}
