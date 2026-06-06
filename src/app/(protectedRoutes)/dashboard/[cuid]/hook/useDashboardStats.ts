"use client";

import { useCallback } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { EventTypes } from "@services/events/eventSystem";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { metricsService } from "@services/metrics";
import { IDashboardStats } from "@interfaces/metrics.interface";

export const DASHBOARD_STATS_QUERY_KEY = (cuid: string) => [
  "dashboard-stats",
  cuid,
];

export function useDashboardStats(cuid: string) {
  const queryClient = useQueryClient();
  const queryKey = DASHBOARD_STATS_QUERY_KEY(cuid);

  // Invalidate on SSE metrics:update events (payment success, refund, etc.)
  useEvent(
    EventTypes.METRICS_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey });
    }, [queryClient, queryKey])
  );

  return useQuery<IDashboardStats>({
    queryKey,
    queryFn: () => metricsService.getDashboardStats(cuid),
    enabled: !!cuid,
    staleTime: 60_000,
    refetchInterval: 5 * 60 * 1000, // fallback poll if SSE disconnects
    throwOnError: false,
  });
}
