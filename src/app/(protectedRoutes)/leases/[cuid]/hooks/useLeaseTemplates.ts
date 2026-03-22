import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS } from "@utils/constants";

export interface LeaseTemplate {
  templateType: string;
  displayName: string;
  description: string;
  category: string;
}

export function useLeaseTemplates(cuid: string) {
  return useQuery<LeaseTemplate[]>({
    enabled: !!cuid,
    queryKey: LEASE_QUERY_KEYS.getLeaseTemplates(cuid),
    queryFn: async () => {
      const result = await leaseService.getLeaseTemplates(cuid);
      return result.templates || [];
    },
    staleTime: 10 * 60 * 1000,
  });
}
