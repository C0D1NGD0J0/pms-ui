import { useState } from "react";
import { userService } from "@src/services";
import { getPersonName } from "@utils/helpers";
import { useQuery } from "@tanstack/react-query";
import {
  PROPERTY_MANAGER_DEPARTMENT_OPTIONS,
  PROPERTY_MANAGER_ROLE_OPTIONS,
} from "@utils/constants";

export interface PropertyManagerQueryParams {
  role?: "super-admin" | "admin" | "staff" | "manager" | "all";
  department?: "maintenance" | "operations" | "accounting" | "management";
  search?: string;
  page?: number;
  limit?: number;
}

// Option values are user uids — what managedBy, assignedStaff and reportsTo requests carry.
export const useGetClientPropertyManagers = (
  cuid: string,
  initialParams?: PropertyManagerQueryParams
) => {
  const [queryParams, setQueryParams] = useState<PropertyManagerQueryParams>(
    initialParams || {}
  );

  const query = useQuery({
    queryKey: ["/assignable-users", cuid, queryParams],
    queryFn: async () => {
      const resp = await userService.getClientPropertyManagers(
        cuid,
        queryParams
      );
      return resp;
    },
    enabled: !!cuid,
  });

  const updateQueryParams = (
    newParams: Partial<PropertyManagerQueryParams>
  ) => {
    setQueryParams((prev) => ({
      ...prev,
      ...newParams,
    }));
  };

  const processData = (data: any) => {
    return (
      data?.items?.map((item: any) => {
        const name = getPersonName(item) || item.email;
        const dept = item.employeeInfo?.department || item.department;
        return {
          label: dept ? `${name} (${dept})` : name,
          value: item.uid,
        };
      }) || []
    );
  };

  return {
    data: query.data,
    propertyManagers: processData(query.data),
    totalCount: query.data?.pagination?.total || 0,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    queryParams,
    updateQueryParams,
    roleOptions: PROPERTY_MANAGER_ROLE_OPTIONS,
    departmentOptions: PROPERTY_MANAGER_DEPARTMENT_OPTIONS,
  };
};
