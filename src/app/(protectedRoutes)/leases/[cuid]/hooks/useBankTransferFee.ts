import { useQuery } from "@tanstack/react-query";
import { SUBSCRIPTION_QUERY_KEYS } from "@utils/constants";
import { subscriptionService } from "@services/subscription";
import type { ISubscriptionPlan } from "@interfaces/subscription.interface";

export interface BankTransferFee {
  percentRate: number;
  capCents: number | null; // null = uncapped
}

/**
 * The bank-transfer (auto-debit) fee as the API's plans report it, so the lease form never
 * shows a stale copy. Shares the plans query the signup page uses; null until it loads.
 */
export function useBankTransferFee(enabled = true): BankTransferFee | null {
  const { data } = useQuery({
    queryKey: [...SUBSCRIPTION_QUERY_KEYS.getSubscriptionPlans(), undefined],
    queryFn: () => subscriptionService.getSubscriptionPlans(),
    enabled,
    // Platform fees change with a deploy, not during a session
    staleTime: 60 * 60 * 1000,
  });

  const plan = (data as ISubscriptionPlan[] | undefined)?.find(
    (entry) => typeof entry.achPercentRate === "number"
  );
  if (!plan) return null;
  return {
    percentRate: plan.achPercentRate as number,
    capCents: plan.achFeeCapCents ?? null,
  };
}
