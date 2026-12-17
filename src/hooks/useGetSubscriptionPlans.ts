import { useQuery } from "@tanstack/react-query";
import { SUBSCRIPTION_QUERY_KEYS } from "@utils/constants";
import { subscriptionService } from "@services/subscription";

/** The plan catalogue (prices, limits, platform fees); it changes with a deploy, not mid-session. */
export const useGetSubscriptionPlans = (currency?: string, enabled = true) => {
  const query = useQuery({
    queryKey: [...SUBSCRIPTION_QUERY_KEYS.getSubscriptionPlans(), currency],
    queryFn: () => subscriptionService.getSubscriptionPlans(currency),
    enabled,
    staleTime: 60 * 60 * 1000,
  });

  return {
    data: query.data,
    totalCount: query.data?.length || 0,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
