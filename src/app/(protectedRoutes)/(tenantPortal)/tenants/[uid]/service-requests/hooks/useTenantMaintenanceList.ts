import { useState, useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { useTableFilter } from "@hooks/useTableFilter";
import { leaseService } from "@services/lease";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { LEASE_QUERY_KEYS, MAINTENANCE_QUERY_KEYS } from "@utils/constants";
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

  const [listQuery, statsQuery, leaseQuery] = useQueries({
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
      {
        queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, { tenantId: uid }),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        queryFn: () => leaseService.getFilteredLeases(cuid, { tenantId: uid } as any),
        enabled: !!cuid && !!uid,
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

  const hasActiveLease = useMemo(() => {
    const raw = leaseQuery.data as { items?: { status: string }[] } | undefined;
    return (raw?.items ?? []).some((l) => l.status === LeaseStatusEnum.ACTIVE);
  }, [leaseQuery.data]);

  return {
    requests,
    stats,
    isLoading: listQuery.isLoading || statsQuery.isLoading,
    isLeaseCheckLoading: leaseQuery.isLoading,
    hasActiveLease,
    statusFilter,
    searchQuery,
    handleStatusFilter: (v: string) => setStatusFilter(v),
    handleSearch,
  };
}
