import { useCallback } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { EventTypes } from "@services/events/eventSystem";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { useQueryClient, useQuery } from "@tanstack/react-query";

export function useVendorServiceRequests(cuid: string, status?: string) {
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
