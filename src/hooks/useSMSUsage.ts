import { useQuery } from "@tanstack/react-query";
import { SUBSCRIPTION_QUERY_KEYS } from "@utils/constants";
import { subscriptionService } from "@services/subscription";

export const useSMSUsage = (cuid: string) => {
  const query = useQuery({
    queryKey: SUBSCRIPTION_QUERY_KEYS.getSMSUsage(cuid),
    queryFn: async () => {
      const resp = await subscriptionService.getSMSUsage(cuid);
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
