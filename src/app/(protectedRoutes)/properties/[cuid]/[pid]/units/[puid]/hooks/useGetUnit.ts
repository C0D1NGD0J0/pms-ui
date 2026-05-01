"use client";
import { useQuery } from "@tanstack/react-query";
import { IUnit } from "@interfaces/unit.interface";
import { propertyUnitService } from "@services/propertyUnit";

export const useGetUnit = (cuid: string, pid: string, puid: string) => {
  const query = useQuery({
    enabled: !!cuid && !!pid && !!puid,
    queryKey: [`/properties/${cuid}/${pid}/units/${puid}`],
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
