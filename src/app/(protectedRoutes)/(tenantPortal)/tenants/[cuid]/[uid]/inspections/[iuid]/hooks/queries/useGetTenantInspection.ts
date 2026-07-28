import { useQuery } from "@tanstack/react-query";
import { inspectionService } from "@services/inspection";

export const useGetTenantInspection = (cuid: string, iuid: string) => {
  return useQuery({
    queryKey: ["/inspection", cuid, iuid],
    queryFn: async () => {
      const res = await inspectionService.getInspection(cuid, iuid);
      return res.data.data;
    },
    enabled: !!cuid && !!iuid,
  });
};
