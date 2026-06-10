"use client";

import { useQuery } from "@tanstack/react-query";
import { metricsService } from "@services/metrics";
import { IDashboardStats } from "@interfaces/metrics.interface";

export const DASHBOARD_STATS_QUERY_KEY = (cuid: string) => [
  "dashboard-stats",
  cuid,
];

export function useDashboardStats(cuid: string) {
  return useQuery<IDashboardStats>({
    queryKey: DASHBOARD_STATS_QUERY_KEY(cuid),
    queryFn: () => metricsService.getDashboardStats(cuid),
    enabled: !!cuid,
    staleTime: 60_000,
    refetchInterval: 5 * 60 * 1000, // poll every 5 min (no dedicated SSE stream yet)
    throwOnError: false,
  });
}
