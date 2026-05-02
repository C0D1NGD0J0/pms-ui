import { useCallback } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { EventTypes } from "@services/events/eventSystem";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type {
  CancelMaintenancePayload,
  MaintenanceRequest,
} from "@interfaces/maintenanceRequest.interface";

export function useTenantServiceRequest(cuid: string, mruid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const queryKey = MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid);

  const { data, isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () => maintenanceService.getRequest(cuid, mruid),
    enabled: !!cuid && !!mruid,
    throwOnError: false,
  });

  const request =
    (data as { data?: MaintenanceRequest } | undefined)?.data ?? null;

  // Refetch when SSE notifies of changes (e.g. vendor accepts, work order submitted)
  useEvent(
    EventTypes.MAINTENANCE_UPDATED,
    useCallback(
      (eventData: any) => {
        if (eventData?.mruid === mruid) {
          queryClient.invalidateQueries({ queryKey });
        }
      },
      [queryClient, mruid, queryKey]
    )
  );

  const cancelMutation = useMutation({
    mutationFn: (payload: CancelMaintenancePayload) =>
      maintenanceService.cancelRequest(cuid, mruid, { reason: payload.reason }),
    onSuccess: () => {
      openNotification(
        "success",
        "Request Cancelled",
        "Your service request has been cancelled."
      );
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getStats(cuid),
      });
    },
    onError: (error) =>
      handleMutationError(error, "Failed to cancel the request."),
  });

  return {
    request,
    isLoading,
    isFetching,
    cancelRequest: (payload: CancelMaintenancePayload) =>
      cancelMutation.mutate(payload),
  };
}
