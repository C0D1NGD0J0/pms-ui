import { leaseService } from "@services/lease";
import { useEvent } from "@hooks/event/useEvent";
import { useCallback, useState, useMemo } from "react";
import { useTableFilter } from "@hooks/useTableFilter";
import { EventTypes } from "@services/events/eventSystem";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { useQueryClient, useQueries } from "@tanstack/react-query";
import { MAINTENANCE_QUERY_KEYS, LEASE_QUERY_KEYS } from "@utils/constants";
import {
  MaintenanceListResponse,
  maintenanceService,
  rawToListItem,
} from "@services/maintenance";
import type {
  MaintenanceListItem,
  MaintenanceStats,
} from "@interfaces/maintenanceRequest.interface";

export function useTenantMaintenanceList(cuid: string, uid: string) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");

  const filters = useMemo(
    () => ({
      status: statusFilter || undefined,
      tenantUid: uid || undefined,
    }),
    [statusFilter, uid]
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
        queryFn: () =>
          leaseService.getFilteredLeases(cuid, { tenantId: uid } as any),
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
    isLoading:
      listQuery.isLoading ||
      statsQuery.isLoading ||
      (listQuery.isFetching && allRequests.length === 0),
    isLeaseCheckLoading: leaseQuery.isLoading,
    hasActiveLease,
    statusFilter,
    searchQuery,
    handleStatusFilter: (v: string) => setStatusFilter(v),
    handleSearch,
  };
}
