import { useCallback } from "react";
import { EventTypes } from "@services/events";
import { leaseService } from "@services/lease";
import { useEvent } from "@hooks/event/useEvent";
import { useTableData } from "@components/Table/hook";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import {
  LEASE_FILTER_OPTIONS,
  LEASE_SORT_OPTIONS,
  LEASE_QUERY_KEYS,
} from "@utils/constants";

export const useGetLeaseStats = (cuid: string) => {
  return useQuery({
    queryKey: LEASE_QUERY_KEYS.getLeaseStats(cuid),
    queryFn: async () => {
      const response = await leaseService.getLeaseStats(cuid);
      return response;
    },
    enabled: !!cuid,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useGetAllLeases = (cuid: string) => {
  const queryClient = useQueryClient();

  useEvent(
    EventTypes.LEASE_UPDATED,
    useCallback(
      (event: { resourceUId?: string } | null) => {
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid),
        });
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getLeaseStats(cuid),
        });
        // A generated lease PDF lands on the lease detail — mark its cache stale too
        if (event?.resourceUId) {
          queryClient.invalidateQueries({
            queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, event.resourceUId),
          });
        }
      },
      [queryClient, cuid]
    )
  );

  const filterOptions = LEASE_FILTER_OPTIONS;
  const sortOptions = LEASE_SORT_OPTIONS;

  const fetchLeases = async (flatParams: any): Promise<any> => {
    const queryParams = {
      pagination: {
        page: flatParams.page || 1,
        limit: flatParams.limit || 10,
        ...(flatParams.sortBy && { sortBy: flatParams.sortBy }),
        ...(flatParams.order && { order: flatParams.order }),
      },
      filter: {
        ...(flatParams.status && { status: flatParams.status }),
        ...(flatParams.search && { search: flatParams.search }),
      },
    };

    return await leaseService.getFilteredLeases(cuid, queryParams);
  };

  const tableData = useTableData({
    queryKeys: LEASE_QUERY_KEYS.getFilteredLeases(cuid),
    fetchFn: fetchLeases,
    paginationConfig: {
      initialLimit: 10,
      initialSortBy: "createdAt",
      initialOrder: "desc",
      initialFilters: {
        status: "",
        search: "",
      },
    },
  });

  const handleSearch = (term: string) => {
    tableData.handleFilterChange("search", term);
  };

  return {
    ...tableData,
    filterOptions,
    sortOptions,
    leases: tableData.data?.items || [],
    totalCount: tableData.data?.pagination?.total || 0,
    handleSearch,
  };
};
