"use client";

import React from "react";
import { useAuth } from "@store/auth.store";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

interface PaymentsLogicParams {
  params: Promise<{ cuid: string }>;
}

export function usePaymentsLogic({ params }: PaymentsLogicParams) {
  const { cuid } = React.use(params);
  const { client, user } = useAuth();
  const chargesEnabled = (user as any)?.paymentProcessor?.chargesEnabled ?? false;
  const payoutsEnabled = (user as any)?.paymentProcessor?.payoutsEnabled ?? false;
  const permission = useUnifiedPermissions();

  const { data: statsData, isLoading } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
    queryFn: async () => await paymentService.getPaymentStats(cuid),
    enabled: !!cuid,
    throwOnError: false,
    meta: {
      onError: (err: unknown) => console.error("[payments] stats query failed:", err),
    },
  });

  const stats = (statsData as any)?.data || null;
  const currency = (client as any)?.settings?.currency || "USD";

  return {
    cuid,
    stats,
    currency,
    isLoading,
    permission,
    chargesEnabled,
    payoutsEnabled,
  };
}
