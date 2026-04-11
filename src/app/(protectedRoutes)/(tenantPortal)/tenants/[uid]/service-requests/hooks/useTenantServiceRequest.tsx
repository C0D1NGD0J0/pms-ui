import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { maintenanceService } from "@services/maintenance";
import { useNotification } from "@hooks/useNotification";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import type {
  CancelMaintenancePayload,
  MaintenanceRequest,
} from "@interfaces/maintenanceRequest.interface";

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useTenantServiceRequest(cuid: string, mruid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const queryKey = MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid);

  const { data, isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () => maintenanceService.getRequest(cuid, mruid),
    enabled: !!cuid && !!mruid,
    throwOnError: false,
  });

  const request =
    (data as { data?: MaintenanceRequest } | undefined)?.data ?? null;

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
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Cancellation Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to cancel the request."
      );
    },
  });

  return {
    request,
    isLoading,
    isFetching,
    cancelRequest: (payload: CancelMaintenancePayload) =>
      cancelMutation.mutate(payload),
  };
}
