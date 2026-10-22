import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS } from "@utils/constants";

export function useGetLeaseByLuid(
  cuid: string,
  luid: string,
  includeFormattedData: boolean = true
) {
  const query = useQuery({
    enabled: !!cuid && !!luid,
    queryKey: [
      ...LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
      includeFormattedData,
    ],
    queryFn: async () => {
      const filters = {
        meta: {
          includeFormattedData,
        },
      };
      const result = await leaseService.getLeaseByLuid(cuid, luid, filters);
      return result;
    },
    staleTime: 2.5 * 60 * 1000,
    // Saves elsewhere (edit page, generated lease PDF events) mark this stale —
    // refetch when the detail page mounts instead of showing the old cache.
    refetchOnMount: true,
  });

  return {
    data: query.data,
    error: query.error,
    refetch: query.refetch,
    isError: query.isError,
    isSuccess: query.isSuccess,
    isLoading: query.isLoading,
  };
}

export function useGetRenewalFormData(cuid: string, luid: string) {
  const query = useQuery({
    enabled: !!cuid && !!luid,
    queryKey: LEASE_QUERY_KEYS.getRenewalFormData(cuid, luid),
    queryFn: async () => {
      const result = await leaseService.getRenewalFormData(cuid, luid);
      return result;
    },
    staleTime: 5 * 60 * 1000,
  });

  return {
    data: query.data,
    error: query.error,
    refetch: query.refetch,
    isError: query.isError,
    isSuccess: query.isSuccess,
    isLoading: query.isLoading,
  };
}
