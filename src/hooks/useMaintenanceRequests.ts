"use client";

import { leaseService } from "@services/lease";
import { useEvent } from "@hooks/event/useEvent";
import { useCallback, useState, useMemo } from "react";
import { useTableFilter } from "@hooks/useTableFilter";
import { EventTypes } from "@services/events/eventSystem";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { MAINTENANCE_QUERY_KEYS, LEASE_QUERY_KEYS } from "@utils/constants";
import {
  keepPreviousData,
  useQueryClient,
  useQueries,
} from "@tanstack/react-query";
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

// ── Types ─────────────────────────────────────────────────────────────────────

export interface UseMaintenanceRequestsOptions {
  /** When provided, scopes list + stats to this tenant (tenant portal usage). */
  tenantId?: string;
  /** Optional property filter (staff portal usage). */
  pid?: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TERMINAL_STATUSES: MRStatus[] = ["completed", "cancelled"];

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useMaintenanceRequests(
  cuid: string,
  options: UseMaintenanceRequestsOptions = {}
) {
  const { tenantId, pid } = options;
  const isTenantMode = !!tenantId;

  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const filters = useMemo(
    () => ({
      status: statusFilter || undefined,
      priority: (!isTenantMode && priorityFilter) || undefined,
      category: (!isTenantMode && categoryFilter) || undefined,
      pid: pid || undefined,
      tenantUid: tenantId || undefined,
    }),
    [statusFilter, priorityFilter, categoryFilter, pid, tenantId, isTenantMode]
  );

  const statsFilters = useMemo(
    () => ({ tenantUid: tenantId || undefined, limit: 100 }),
    [tenantId]
  );

  useEvent(
    EventTypes.MAINTENANCE_UPDATED,
    useCallback(
      (payload: any) => {
        queryClient.invalidateQueries({
          queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid),
        });
        if (payload?.resourceUId) {
          queryClient.invalidateQueries({
            queryKey: MAINTENANCE_QUERY_KEYS.getRequest(
              cuid,
              payload.resourceUId
            ),
          });
        }
        if (!isTenantMode) {
          queryClient.invalidateQueries({
            queryKey: MAINTENANCE_QUERY_KEYS.getStats(cuid),
          });
        }
      },
      [queryClient, cuid, isTenantMode]
    )
  );

  const [listQuery, statsQuery, leaseQuery] = useQueries({
    queries: [
      {
        queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, filters),
        queryFn: () => maintenanceService.listRequests(cuid, filters),
        enabled: !!cuid && (!isTenantMode || !!tenantId),
        throwOnError: false,
        placeholderData: keepPreviousData,
      },
      // Staff mode: use dedicated stats endpoint.
      // Tenant mode: fetch unfiltered list for client-side stats aggregation.
      isTenantMode
        ? {
            queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, statsFilters),
            queryFn: () => maintenanceService.listRequests(cuid, statsFilters),
            enabled: !!cuid && !!tenantId,
            throwOnError: false,
            placeholderData: keepPreviousData,
          }
        : {
            queryKey: MAINTENANCE_QUERY_KEYS.getStats(cuid),
            queryFn: () => maintenanceService.getStats(cuid),
            enabled: !!cuid,
            throwOnError: false,
          },
      {
        queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, {
          tenantId: tenantId,
        }),

        queryFn: () =>
          leaseService.getFilteredLeases(cuid, { tenantId } as any),
        enabled: isTenantMode && !!cuid && !!tenantId,
        throwOnError: false,
      },
    ],
  });

  // ── Derived data ──────────────────────────────────────────────────────────────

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

  const stats = useMemo<MaintenanceStats | null>(() => {
    if (isTenantMode) {
      const rawStatsItems = (
        statsQuery.data as MaintenanceListResponse | undefined
      )?.data?.items;
      if (!rawStatsItems && statsQuery.isLoading) return null;
      const allItems = (rawStatsItems ?? []).map(rawToListItem);
      return {
        total: allItems.length,
        open: allItems.filter((r) => !TERMINAL_STATUSES.includes(r.status))
          .length,
        assigned: allItems.filter((r) => r.status === "assigned").length,
        inProgress: allItems.filter((r) => r.status === "in_progress").length,
        awaitingInvoice: allItems.filter((r) => r.status === "awaiting_invoice")
          .length,
        completed: allItems.filter((r) => r.status === "completed").length,
        cancelled: allItems.filter((r) => r.status === "cancelled").length,
        pending: allItems.filter((r) => r.status === "pending").length,
        pendingInvoices: allItems.filter((r) => r.status === "awaiting_invoice")
          .length,
        avgResolutionDays: 0,
        byCategory: {},
        byPriority: {},
      };
    }

    return (
      (statsQuery.data as { data?: MaintenanceStats } | undefined)?.data ?? null
    );
  }, [isTenantMode, statsQuery.data, statsQuery.isLoading]);

  const hasActiveLease = useMemo(() => {
    if (!isTenantMode) return false;
    const raw = leaseQuery.data as { items?: { status: string }[] } | undefined;
    return (raw?.items ?? []).some((l) => l.status === LeaseStatusEnum.ACTIVE);
  }, [isTenantMode, leaseQuery.data]);

  // ── Return ────────────────────────────────────────────────────────────────────

  return {
    requests,
    stats,
    isLoading:
      listQuery.isLoading ||
      statsQuery.isLoading ||
      (listQuery.isFetching && allRequests.length === 0),
    // Tenant-mode extras (undefined / false in staff mode)
    isLeaseCheckLoading: isTenantMode ? leaseQuery.isLoading : false,
    hasActiveLease,
    // Filters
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
