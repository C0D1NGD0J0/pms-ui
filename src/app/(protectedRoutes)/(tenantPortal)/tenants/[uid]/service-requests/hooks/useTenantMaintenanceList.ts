import { useState, useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { useTableFilter } from "@hooks/useTableFilter";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import {
  maintenanceService,
  MaintenanceListResponse,
  rawToListItem,
} from "@services/maintenance";
import type {
  MaintenanceListItem,
  MaintenanceStats,
} from "@interfaces/maintenanceRequest.interface";

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useTenantMaintenanceList(cuid: string, uid: string) {
  const [statusFilter, setStatusFilter] = useState("");

  const filters = useMemo(
    () => ({
      status: statusFilter || undefined,
      tenantUid: uid || undefined,
    }),
    [statusFilter, uid]
  );

  const [listQuery, statsQuery] = useQueries({
    queries: [
      {
        queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, filters),
        queryFn: () => maintenanceService.listRequests(cuid, filters),
        enabled: !!cuid && !!uid,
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
  } = useTableFilter({
    data: allRequests,
    searchFields: ["title", "mruid"],
  });

  const stats = useMemo(
    () =>
      (statsQuery.data as { data?: MaintenanceStats } | undefined)?.data ??
      null,
    [statsQuery.data]
  );

  return {
    requests,
    stats,
    isLoading: listQuery.isLoading || statsQuery.isLoading,
    statusFilter,
    searchQuery,
    handleStatusFilter: (v: string) => setStatusFilter(v),
    handleSearch,
  };
}
