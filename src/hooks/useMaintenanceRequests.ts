"use client";

import { leaseService } from "@services/lease";
import { useDebounce } from "@hooks/useDebounce";
import { useEvent } from "@hooks/event/useEvent";
import { EventTypes } from "@services/events/eventSystem";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { type ChangeEvent, useCallback, useState, useMemo } from "react";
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
  /**
   * Tenant portal opened by a unit owner. The server already limits owners to their own
   * units' requests (including ones staff filed), so the list isn't narrowed to tenantId.
   */
  isUnitOwner?: boolean;
  /** Optional property filter (staff portal usage). */
  pid?: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TERMINAL_STATUSES: MRStatus[] = ["completed", "cancelled"];
export const MAINTENANCE_LIST_PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useMaintenanceRequests(
  cuid: string,
  options: UseMaintenanceRequestsOptions = {}
) {
  const { tenantId, pid, isUnitOwner = false } = options;
  const isTenantMode = !!tenantId;
  const requesterUid = isUnitOwner ? undefined : tenantId;

  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(searchQuery.trim(), SEARCH_DEBOUNCE_MS);

  // Paging and search run on the server, so every page reflects the whole result set
  const filters = useMemo(
    () => ({
      status: statusFilter || undefined,
      priority: (!isTenantMode && priorityFilter) || undefined,
      category: (!isTenantMode && categoryFilter) || undefined,
      pid: pid || undefined,
      tenantUid: requesterUid || undefined,
      search: debouncedSearch || undefined,
      page,
      limit: MAINTENANCE_LIST_PAGE_SIZE,
    }),
    [
      statusFilter,
      priorityFilter,
      categoryFilter,
      pid,
      requesterUid,
      isTenantMode,
      debouncedSearch,
      page,
    ]
  );

  const statsFilters = useMemo(
    () => ({ tenantUid: requesterUid || undefined, limit: 100 }),
    [requesterUid]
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
        enabled: isTenantMode && !isUnitOwner && !!cuid && !!tenantId,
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

  const requests = useMemo<MaintenanceListItem[]>(
    () => rawItems.map(rawToListItem),
    [rawItems]
  );

  const totalCount =
    (listQuery.data as MaintenanceListResponse | undefined)?.data?.pagination
      ?.total ?? requests.length;

  // Any change to what is being listed starts again from the first page
  const handleStatusFilter = useCallback((value: string) => {
    setStatusFilter(value);
    setPage(1);
  }, []);

  const handlePriorityFilter = useCallback((value: string) => {
    setPriorityFilter(value);
    setPage(1);
  }, []);

  const handleCategoryFilter = useCallback((value: string) => {
    setCategoryFilter(value);
    setPage(1);
  }, []);

  const handleSearch = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(1);
  }, []);

  const resetSearch = useCallback(() => {
    setSearchQuery("");
    setPage(1);
  }, []);

  const handlePageChange = useCallback((nextPage: number) => {
    setPage(nextPage);
  }, []);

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

  // Tenants need an active lease to report an issue; owners need none (the form checks they
  // have a unit)
  const canFileRequest = useMemo(() => {
    if (!isTenantMode) return false;
    if (isUnitOwner) return true;
    const raw = leaseQuery.data as { items?: { status: string }[] } | undefined;
    return (raw?.items ?? []).some((l) => l.status === LeaseStatusEnum.ACTIVE);
  }, [isTenantMode, isUnitOwner, leaseQuery.data]);

  // ── Return ────────────────────────────────────────────────────────────────────

  return {
    requests,
    stats,
    isLoading:
      listQuery.isLoading ||
      statsQuery.isLoading ||
      (listQuery.isFetching && requests.length === 0),
    // Tenant-mode extras (undefined / false in staff mode)
    isLeaseCheckLoading: isTenantMode ? leaseQuery.isLoading : false,
    canFileRequest,
    // Pagination
    pagination: { page, limit: MAINTENANCE_LIST_PAGE_SIZE },
    totalCount,
    handlePageChange,
    // Filters
    statusFilter,
    priorityFilter,
    categoryFilter,
    searchQuery,
    handleStatusFilter,
    handlePriorityFilter,
    handleCategoryFilter,
    handleSearch,
    resetSearch,
  };
}
