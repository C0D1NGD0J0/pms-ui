import { useAuth } from "@store/auth.store";
import { subscriptionService } from "@services/subscription";
import { useQueryClient, useQuery } from "@tanstack/react-query";

export const ENTITLEMENTS_QUERY_KEY = "entitlements";

export function useEntitlementsQuery() {
  const { client } = useAuth();
  const cuid = client?.cuid;

  return useQuery({
    queryKey: [ENTITLEMENTS_QUERY_KEY, cuid],
    queryFn: () => {
      if (!cuid) throw new Error("No cuid provided");
      return subscriptionService.getEntitlements(cuid);
    },
    enabled: !!cuid,
    staleTime: 5 * 60 * 1000, // 5 min — matches useEntitlementsUsage
    refetchOnWindowFocus: true,
    retry: (failureCount, error) => {
      const status = (error as any)?.response?.status;
      if (status >= 400 && status < 500) return false;
      return failureCount < 2;
    },
  });
}

export function useInvalidateEntitlements() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: [ENTITLEMENTS_QUERY_KEY] });
}
