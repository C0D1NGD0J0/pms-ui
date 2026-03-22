import { clientService } from "@services/client";
import { useMutation } from "@tanstack/react-query";
import { useNotification } from "@hooks/useNotification";

export function useIdentityVerification(cuid: string) {
  const { openNotification } = useNotification();

  const verifyMutation = useMutation({
    mutationFn: () => clientService.initiateIdentityVerification(cuid),
    onSuccess: (data) => {
      window.location.href = data.url;
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to start verification";
      openNotification("error", "Verification Error", msg);
    },
  });

  return {
    verifyMutation,
    isVerifying: verifyMutation.isPending,
  };
}
