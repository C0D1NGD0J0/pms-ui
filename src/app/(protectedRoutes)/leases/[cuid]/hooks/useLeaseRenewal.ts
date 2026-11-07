import { leaseService } from "@services/lease";
import { getApiErrorMessage } from "@utils/helpers";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  LeaseRenewalFormValues,
  LeaseRenewalResponse,
} from "@interfaces/lease.interface";

export function useLeaseRenewal(cuid: string, luid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  return useMutation({
    mutationFn: async (renewalData: LeaseRenewalFormValues) => {
      const result = await leaseService.renewLease(cuid, luid, renewalData);
      return result.data as LeaseRenewalResponse;
    },
    onSuccess: (data) => {
      // Invalidate original lease query
      queryClient.invalidateQueries({
        queryKey: [`/leases/${cuid}/${luid}`],
      });

      // Invalidate lease list
      queryClient.invalidateQueries({
        queryKey: [`/leases/${cuid}`],
      });

      openNotification(
        "success",
        "Lease Renewal Created",
        "The renewal lease has been created successfully. Next step: Send for signatures."
      );

      // Advisory compliance warnings (e.g. rent exceeds the jurisdiction guideline)
      data?.warnings?.forEach((warning) => {
        openNotification("warning", "Compliance Notice", warning.message);
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Renewal Failed",
        getApiErrorMessage(error, "Failed to create lease renewal")
      );
    },
  });
}
