import { useQuery } from "@tanstack/react-query";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";

export function useVendorServiceRequests(cuid: string, status?: string) {
  return useQuery({
    enabled: !!cuid,
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, {
      status,
      vendorView: true,
    }),
    queryFn: () =>
      maintenanceService.listRequests(cuid, {
        status: status || undefined,
        limit: 50,
      }),
  });
}
