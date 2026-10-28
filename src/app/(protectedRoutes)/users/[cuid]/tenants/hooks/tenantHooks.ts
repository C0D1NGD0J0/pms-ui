import { useState } from "react";
import { userService } from "@services/index";
import { useUserMutations } from "@hooks/useUserMutations";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { IFilteredTenantsParams } from "@interfaces/user.interface";
import {
  COMMON_STATUS_OPTIONS,
  COMMON_SORT_OPTIONS,
  USER_QUERY_KEYS,
} from "@src/utils";

export const useGetClientTenant = (
  cuid: string,
  uid: string,
  include?: string[]
) => {
  const query = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: [
      ...USER_QUERY_KEYS.getClientTenant(cuid, uid),
      ...(include ?? []),
    ],
    queryFn: async () => {
      const response = await userService.getClientTenantDetails(
        cuid,
        uid,
        include
      );
      return response;
    },
    // Keep previous data visible while fetching new tab data — prevents
    // tenant becoming undefined on tab switch which causes full-page flash.
    placeholderData: keepPreviousData,
  });

  return {
    tenant: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    isError: query.isError,
    isSuccess: query.isSuccess,
    refetch: query.refetch,
  };
};

export const useUpdateTenant = (cuid: string, uid: string) => {
  const { updateUser, isUpdating } = useUserMutations({
    entityLabel: "Tenant",
    updateFn: (data: any) => userService.updateTenant(cuid, uid, data),
    removeFn: () => userService.removeUser(cuid, uid),
    invalidateOnUpdate: [[`/users/${cuid}/filtered-tenants`]],
    invalidateOnRemove: [],
  });

  return { ...updateUser, isPending: isUpdating };
};

export const useDeactivateTenant = (cuid: string, uid: string) => {
  const { removeUser, isRemoving } = useUserMutations({
    entityLabel: "Tenant",
    updateFn: (data: any) => userService.updateTenant(cuid, uid, data),
    removeFn: () => userService.removeUser(cuid, uid),
    invalidateOnUpdate: [],
    invalidateOnRemove: [
      [`/users/${cuid}/filtered-tenants`],
      USER_QUERY_KEYS.getClientTenant(cuid, uid),
    ],
    silenceRemoveError: true,
  });

  return { ...removeUser, isPending: isRemoving };
};

export const useReconnectTenant = (cuid: string, uid: string) => {
  const { reconnectUser, isReconnecting } = useUserMutations({
    entityLabel: "Tenant",
    updateFn: (data: any) => userService.updateTenant(cuid, uid, data),
    removeFn: () => userService.removeUser(cuid, uid),
    reconnectFn: (targetUid?: string) =>
      userService.reconnectUser(cuid, targetUid || uid),
    invalidateOnUpdate: [],
    invalidateOnRemove: [],
    invalidateOnReconnect: [
      [`/users/${cuid}/filtered-tenants`],
      USER_QUERY_KEYS.getClientTenant(cuid, uid),
    ],
  });

  return { ...reconnectUser!, isPending: isReconnecting };
};

export const useGetTenants = (
  cuid: string,
  initialParams?: IFilteredTenantsParams
) => {
  const baseParams: IFilteredTenantsParams = {
    status: initialParams?.status || "active",
    page: initialParams?.page || 1,
    limit: initialParams?.limit || 10,
    sortBy: initialParams?.sortBy || "",
    search: initialParams?.search || "",
    sort: initialParams?.sort || "desc",
  };
  const [queryParams, setQueryParams] = useState<IFilteredTenantsParams>(
    baseParams || { page: 1, limit: 10 }
  );

  const query = useQuery({
    queryKey: [USER_QUERY_KEYS.getClientTenants, cuid, queryParams],
    queryFn: async () => {
      const tenantQuery = {
        ...(queryParams.page && { page: queryParams.page }),
        ...(queryParams.limit && { limit: queryParams.limit }),
        ...(queryParams.sortBy && { sortBy: queryParams.sortBy }),
        ...(queryParams.sort && { sort: queryParams.sort }),
        ...(queryParams.search && { search: queryParams.search }),
        ...(queryParams.status && { status: queryParams.status }),
      };
      const resp = await userService.getTenants(cuid, tenantQuery);
      return resp;
    },
  });

  const updateQueryParams = (newParams: Partial<IFilteredTenantsParams>) => {
    setQueryParams((prev: IFilteredTenantsParams) => ({
      ...prev,
      ...newParams,
    }));
  };

  const handlePageChange = (page: number) => {
    updateQueryParams({ page });
  };

  const handleLimitChange = (limit: number) => {
    updateQueryParams({ limit, page: 1 });
  };

  const handleSortDirectionChange = () => {
    const currentSort = queryParams.sort || "desc";
    const newSort = currentSort === "asc" ? "desc" : "asc";
    updateQueryParams({ sort: newSort });
  };

  const handleSortByChange = (sortBy: string) => {
    updateQueryParams({ sortBy });
  };

  const handleSearch = (search: string) => {
    updateQueryParams({ search, page: 1 });
  };

  const handleStatusFilter = (status: "active" | "inactive" | "") => {
    updateQueryParams({ status: status || undefined, page: 1 });
  };

  const sortOptions = COMMON_SORT_OPTIONS;
  const statusOptions = COMMON_STATUS_OPTIONS;

  return {
    tenants: query.data?.items || [],
    totalCount: query.data?.pagination?.total || 0,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    pagination: {
      page: queryParams.page || 1,
      limit: queryParams.limit || 10,
      sortBy: queryParams.sortBy,
      sort: queryParams.sort,
    },
    queryParams,
    updateQueryParams,
    handlePageChange,
    handleLimitChange,
    handleSortDirectionChange,
    handleSortByChange,
    handleSearch,
    handleStatusFilter,
    // Filter options
    sortOptions,
    statusOptions,
  };
};
