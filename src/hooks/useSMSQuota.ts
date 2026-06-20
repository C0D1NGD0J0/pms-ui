import { useQuery } from "@tanstack/react-query";
import { SUBSCRIPTION_QUERY_KEYS } from "@utils/constants";
import { subscriptionService } from "@services/subscription";

export const useSMSQuota = (cuid: string) => {
  const query = useQuery({
    queryKey: SUBSCRIPTION_QUERY_KEYS.getSMSQuota(cuid),
    queryFn: async () => {
      const resp = await subscriptionService.getSMSQuota(cuid);
      return resp;
    },
    enabled: !!cuid,
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
