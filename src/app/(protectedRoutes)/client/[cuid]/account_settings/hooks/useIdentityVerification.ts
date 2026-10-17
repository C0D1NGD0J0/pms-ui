import { EventTypes } from "@services/events";
import { clientService } from "@services/client";
import { useEvent } from "@hooks/event/useEvent";
import { getApiErrorMessage } from "@utils/helpers";
import { CLIENT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export function useIdentityVerification(cuid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const verifyMutation = useMutation({
    mutationFn: () => clientService.initiateIdentityVerification(cuid),
    onSuccess: (session) => {
      window.location.href = session.url;
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Verification Error",
        getApiErrorMessage(error, "Failed to start verification")
      );
    },
  });

  // Stripe Identity webhooks arrive over SSE — refresh client details in place.
  // No toast: the server persists a bell notification for the same event.
  const refreshClientDetails = () =>
    queryClient.invalidateQueries({
      queryKey: CLIENT_QUERY_KEYS.getClientBycuid(cuid),
    });

  useEvent(EventTypes.IDENTITY_VERIFIED, refreshClientDetails);
  useEvent(EventTypes.IDENTITY_REQUIRES_INPUT, refreshClientDetails);

  return {
    verifyMutation,
    isVerifying: verifyMutation.isPending,
  };
}
