import { useQuery } from "@tanstack/react-query";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";

export function useVendorInvoices(cuid: string) {
  return useQuery({
    enabled: !!cuid,
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, {
      status: "completed",
      vendorInvoices: true,
    }),
    queryFn: () =>
      maintenanceService.listRequests(cuid, { status: "completed", limit: 50 }),
  });
}
