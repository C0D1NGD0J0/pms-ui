import { UNLIMITED_PLAN_LIMIT } from "@utils/constants";
import type { ISubscriptionPlan } from "@interfaces/subscription.interface";

/** Plan limits use -1 for "no limit" (mirrors the API's planLimits.utils). */
export const isUnlimited = (limit: number | null | undefined): boolean =>
  limit === UNLIMITED_PLAN_LIMIT;

/**
 * The cheapest plan above the current one that includes the feature, and the lines it
 * adds to the plan below it ("Everything in Growth" is implied, so it's dropped).
 */
export const findUnlockingPlan = (
  plans: ISubscriptionPlan[] | undefined,
  featureKey: string | undefined,
  currentPlanName: string | undefined
): { plan: ISubscriptionPlan; additions: string[] } | null => {
  if (!plans?.length || !featureKey) return null;

  const byOrder = [...plans].sort((a, b) => a.displayOrder - b.displayOrder);
  const currentOrder =
    byOrder.find((plan) => plan.planName === currentPlanName)?.displayOrder ??
    0;
  const plan = byOrder.find(
    (candidate) =>
      candidate.displayOrder > currentOrder &&
      candidate.entitlements?.[featureKey] === true
  );
  if (!plan) return null;

  const additions = plan.featureList.filter(
    (line) => !/^everything in /i.test(line)
  );
  return { plan, additions };
};
