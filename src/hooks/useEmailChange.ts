import { useTranslations } from "next-intl";
import { userService } from "@services/users";
import { getApiErrorMessage } from "@utils/helpers";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation, QueryKey } from "@tanstack/react-query";

interface UseEmailChangeOptions {
  cuid: string;
  /** Set when staff change a tenant's email; omit to change the signed-in user's own email */
  tenantUid?: string;
  /** Queries that show the pending email and must refetch after any change */
  invalidateKeys: QueryKey[];
}

/**
 * Login-email changes are verified: the API emails a link to the new address and the email
 * only switches once it is confirmed. Forms must never send the email in their profile payload.
 */
export function useEmailChange({
  cuid,
  tenantUid,
  invalidateKeys,
}: UseEmailChangeOptions) {
  const t = useTranslations("emailChange");
  const queryClient = useQueryClient();
  const { message } = useNotification();

  const refreshPendingState = () =>
    invalidateKeys.forEach((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    );

  const showError = (error: unknown) =>
    message.error(getApiErrorMessage(error, t("requestFailed")));

  const requestMutation = useMutation({
    mutationFn: (newEmail: string) =>
      userService.requestEmailChange(cuid, newEmail, tenantUid),
    onSuccess: (_data, newEmail) => {
      message.success(t("requested", { email: newEmail }));
      refreshPendingState();
    },
    onError: showError,
  });

  const resendMutation = useMutation({
    mutationFn: () => userService.resendEmailChange(cuid, tenantUid),
    onSuccess: (response) => {
      message.success(t("resent", { email: response?.pendingEmail ?? "" }));
    },
    onError: showError,
  });

  const cancelMutation = useMutation({
    mutationFn: () => userService.cancelEmailChange(cuid, tenantUid),
    onSuccess: () => {
      message.success(t("cancelled"));
      refreshPendingState();
    },
    onError: showError,
  });

  return {
    requestEmailChange: requestMutation.mutateAsync,
    resendEmailChange: () => resendMutation.mutate(),
    cancelEmailChange: () => cancelMutation.mutate(),
    isRequesting: requestMutation.isPending,
    isResending: resendMutation.isPending,
    isCancelling: cancelMutation.isPending,
  };
}
