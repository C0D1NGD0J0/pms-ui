import { useQuery } from "@tanstack/react-query";
import { SUBSCRIPTION_QUERY_KEYS } from "@utils/constants";
import { subscriptionService } from "@services/subscription";

export const useSMSLogs = (
  cuid: string,
  filters?: {
    messageType?: string;
    status?: string;
    limit?: number;
    page?: number;
  }
) => {
  const query = useQuery({
    queryKey: [...SUBSCRIPTION_QUERY_KEYS.getSMSLogs(cuid), filters],
    queryFn: async () => {
      const resp = await subscriptionService.getSMSLogs(cuid, filters);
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
