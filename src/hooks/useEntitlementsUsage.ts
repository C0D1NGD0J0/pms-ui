import { EventTypes } from "@services/events";
import { useEvent } from "@hooks/event/useEvent";
import { subscriptionService } from "@services/subscription";
import { useQueryClient, useQuery } from "@tanstack/react-query";

export const ENTITLEMENTS_USAGE_QUERY_KEY = "entitlementsUsage";

/**
 * Fetches subscription usage and limits for entitlements checking
 * Data includes: properties, units, seats usage and limits
 */
export function useEntitlementsUsage(cuid: string | undefined) {
  const queryClient = useQueryClient();
  // The verification banner reads this: refresh it as soon as the identity check moves on
  const refreshUsage = () =>
    queryClient.invalidateQueries({
      queryKey: [ENTITLEMENTS_USAGE_QUERY_KEY, cuid],
    });
  useEvent(EventTypes.IDENTITY_VERIFIED, refreshUsage);
  useEvent(EventTypes.IDENTITY_UPDATED, refreshUsage);

  return useQuery({
    queryKey: [ENTITLEMENTS_USAGE_QUERY_KEY, cuid],
    queryFn: () => {
      if (!cuid) throw new Error("No cuid provided");
      return subscriptionService.getPlanUsage(cuid);
    },
    enabled: !!cuid,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error) => {
      // Don't retry client errors (400) — subscription-not-found won't self-heal
      const status = (error as any)?.response?.status;
      if (status >= 400 && status < 500) return false;
      return failureCount < 2;
    },
  });
}
