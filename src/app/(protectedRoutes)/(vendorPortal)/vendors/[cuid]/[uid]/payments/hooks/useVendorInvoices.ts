import { useCallback } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { EventTypes } from "@services/events/eventSystem";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { useQueryClient, useQuery } from "@tanstack/react-query";

export function useVendorInvoices(cuid: string) {
  const queryClient = useQueryClient();

  useEvent(
    EventTypes.MAINTENANCE_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid),
      });
    }, [queryClient, cuid])
  );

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
