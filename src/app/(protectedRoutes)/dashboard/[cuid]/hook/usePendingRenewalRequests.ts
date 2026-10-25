import { useCallback } from "react";
import { EventTypes } from "@services/events";
import { leaseService } from "@services/lease";
import { useEvent } from "@hooks/event/useEvent";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import type { PendingRenewalRequest } from "@interfaces/offboarding.interface";

/** Tenant renewal requests awaiting a decision (managers and above). */
export function usePendingRenewalRequests(cuid: string, enabled: boolean) {
  const queryClient = useQueryClient();
  const queryKey = LEASE_QUERY_KEYS.getPendingRenewalRequests(cuid);

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => leaseService.getPendingRenewalRequests(cuid),
    enabled: !!cuid && enabled,
    staleTime: 5 * 60 * 1000,
  });

  // renewal-requested / renewal-decided arrive as lease events
  useEvent(
    EventTypes.LEASE_UPDATED,
    useCallback(() => {
      if (!enabled) return;
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getPendingRenewalRequests(cuid),
      });
    }, [queryClient, cuid, enabled])
  );

  const pendingRenewalRequests: PendingRenewalRequest[] = data?.data ?? [];

  return {
    pendingRenewalRequests,
    pendingRenewalLoading: enabled && isLoading,
  };
}
