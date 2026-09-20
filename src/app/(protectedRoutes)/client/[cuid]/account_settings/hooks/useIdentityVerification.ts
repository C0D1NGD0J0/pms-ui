import { clientService } from "@services/client";
import { useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "@utils/helpers";
import { useNotification } from "@hooks/useNotification";

export function useIdentityVerification(cuid: string) {
  const { openNotification } = useNotification();

  const verifyMutation = useMutation({
    mutationFn: () => clientService.initiateIdentityVerification(cuid),
    onSuccess: (data) => {
      window.location.href = data.data.url;
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Verification Error",
        getApiErrorMessage(error, "Failed to start verification")
      );
    },
  });

  return {
    verifyMutation,
    isVerifying: verifyMutation.isPending,
  };
}
