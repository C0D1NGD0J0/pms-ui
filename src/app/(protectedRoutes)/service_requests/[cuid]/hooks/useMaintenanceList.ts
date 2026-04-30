import { useEvent } from "@hooks/event/useEvent";
import { useCallback, useState, useMemo } from "react";
import { useTableFilter } from "@hooks/useTableFilter";
import { EventTypes } from "@services/events/eventSystem";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { useQueryClient, useQueries } from "@tanstack/react-query";
import {
  MaintenanceListResponse,
  maintenanceService,
  rawToListItem,
} from "@services/maintenance";
import type {
  MaintenanceListItem,
  MaintenanceStats,
  MRPriority,
  MRCategory,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

export type {
  MaintenanceListItem as MaintenanceRequest,
  MaintenanceStats,
  MRStatus,
  MRPriority,
  MRCategory,
};

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useMaintenanceList(cuid: string) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const filters = useMemo(
    () => ({
      status: statusFilter || undefined,
      priority: priorityFilter || undefined,
      category: categoryFilter || undefined,
    }),
    [statusFilter, priorityFilter, categoryFilter]
  );

  useEvent(
    EventTypes.MAINTENANCE_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getStats(cuid),
      });
    }, [queryClient, cuid])
  );

  const [listQuery, statsQuery] = useQueries({
    queries: [
      {
        queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, filters),
        queryFn: () => maintenanceService.listRequests(cuid, filters),
        enabled: !!cuid,
        throwOnError: false,
      },
      {
        queryKey: MAINTENANCE_QUERY_KEYS.getStats(cuid),
        queryFn: () => maintenanceService.getStats(cuid),
        enabled: !!cuid,
        throwOnError: false,
      },
    ],
  });

  const rawItems = useMemo(
    () =>
      (listQuery.data as MaintenanceListResponse | undefined)?.data?.items ??
      [],
    [listQuery.data]
  );

  const allRequests = useMemo<MaintenanceListItem[]>(
    () => rawItems.map(rawToListItem),
    [rawItems]
  );

  const {
    filteredData: requests,
    searchTerm: searchQuery,
    handleSearchChange: handleSearch,
    clearSearch: resetSearch,
  } = useTableFilter({
    data: allRequests,
    searchFields: ["title", "mruid"],
  });

  const stats = useMemo<MaintenanceStats | null>(
    () =>
      (statsQuery.data as { data?: MaintenanceStats } | undefined)?.data ??
      null,
    [statsQuery.data]
  );

  return {
    requests,
    stats,
    isLoading:
      listQuery.isLoading ||
      statsQuery.isLoading ||
      (listQuery.isFetching && allRequests.length === 0),
    statusFilter,
    priorityFilter,
    categoryFilter,
    searchQuery,
    handleStatusFilter: (v: string) => setStatusFilter(v),
    handlePriorityFilter: (v: string) => setPriorityFilter(v),
    handleCategoryFilter: (v: string) => setCategoryFilter(v),
    handleSearch,
    resetSearch,
  };
}
