"use client";
import { useQuery } from "@tanstack/react-query";
import { IUnit } from "@interfaces/unit.interface";
import { PROPERTY_QUERY_KEYS } from "@utils/constants";
import { propertyUnitService } from "@services/propertyUnit";

export const useGetUnit = (cuid: string, pid: string, puid: string) => {
  const query = useQuery({
    enabled: !!cuid && !!pid && !!puid,
    queryKey: PROPERTY_QUERY_KEYS.getPropertyUnitByPuid(pid, cuid, puid),
    queryFn: async () => {
      const response = await propertyUnitService.getUnit(cuid, pid, puid);
      return ((response as any)?.data as IUnit) ?? (response as any as IUnit);
    },
  });

  return {
    unit: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
