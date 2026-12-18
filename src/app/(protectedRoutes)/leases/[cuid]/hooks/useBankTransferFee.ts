import { useGetSubscriptionPlans } from "@hooks/useGetSubscriptionPlans";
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
  const { data } = useGetSubscriptionPlans(undefined, enabled);

  const plan = (data as ISubscriptionPlan[] | undefined)?.find(
    (entry) => typeof entry.achPercentRate === "number"
  );
  if (!plan) return null;
  return {
    percentRate: plan.achPercentRate as number,
    capCents: plan.achFeeCapCents ?? null,
  };
}
