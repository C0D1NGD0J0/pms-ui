import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { userService } from "@services/users";
import { getApiErrorMessage } from "@utils/helpers";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation, QueryKey } from "@tanstack/react-query";

interface UseEmailChangeOptions {
  cuid: string;
  /** The user whose sign-in email changes: the signed-in user or the tenant/vendor being edited */
  uid: string;
  currentEmail: string;
  pendingEmail: string | null;
  /** Queries that show the pending email and must refetch after any change */
  invalidateKeys: QueryKey[];
}

type ValuesWithEmail = { personalInfo?: { email?: string } };

export interface EmailChangeSubmitResult {
  hasChanges: boolean;
  emailRequested: boolean;
  changesSaved: boolean;
  allSucceeded: boolean;
}

/**
 * Sign-in email changes are verified: the API emails a link to the new address and the email
 * only switches once it is confirmed. Forms must never send the email in their profile payload.
 */
export function useEmailChange({
  cuid,
  uid,
  currentEmail,
  pendingEmail,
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
      userService.requestEmailChange(cuid, uid, newEmail),
    onSuccess: (_data, newEmail) => {
      message.success(t("requested", { email: newEmail }));
      refreshPendingState();
    },
    onError: showError,
  });

  const resendMutation = useMutation({
    mutationFn: (email: string) =>
      userService.requestEmailChange(cuid, uid, email),
    onSuccess: (_data, email) => {
      message.success(t("resent", { email }));
    },
    onError: showError,
  });

  const cancelMutation = useMutation({
    mutationFn: () => userService.cancelEmailChange(cuid, uid),
    onSuccess: () => {
      message.success(t("cancelled"));
      refreshPendingState();
    },
    onError: showError,
  });

  const extractRequestedEmail = (email?: string) => {
    const requested = email?.trim().toLowerCase();
    return requested && requested !== currentEmail.toLowerCase()
      ? requested
      : null;
  };

  /**
   * Splits the email out of the changed values, saves the rest and requests the verified email
   * change in parallel. The form's email is reset to the current one once the request is sent.
   */
  const submitWithEmail = async <T extends ValuesWithEmail>(
    changedValues: T,
    saveChanges: (changes: T) => Promise<unknown>,
    resetEmailField?: () => void
  ): Promise<EmailChangeSubmitResult> => {
    const { personalInfo, ...rest } = changedValues;
    const { email, ...otherPersonalInfo } = personalInfo ?? {};
    const otherChanges = (
      Object.keys(otherPersonalInfo).length > 0
        ? { ...rest, personalInfo: otherPersonalInfo }
        : rest
    ) as T;

    const newEmail = extractRequestedEmail(email);
    const hasOtherChanges = Object.keys(otherChanges).length > 0;
    if (!newEmail && !hasOtherChanges) {
      return {
        hasChanges: false,
        emailRequested: false,
        changesSaved: false,
        allSucceeded: true,
      };
    }

    const [emailResult, saveResult] = await Promise.allSettled([
      newEmail ? requestMutation.mutateAsync(newEmail) : null,
      hasOtherChanges ? saveChanges(otherChanges) : null,
    ]);
    const emailRequested = !!newEmail && emailResult.status === "fulfilled";
    const changesSaved = hasOtherChanges && saveResult.status === "fulfilled";
    if (emailRequested) resetEmailField?.();

    return {
      hasChanges: true,
      emailRequested,
      changesSaved,
      allSucceeded:
        emailResult.status === "fulfilled" && saveResult.status === "fulfilled",
    };
  };

  const resendEmailChange = resendMutation.mutate;
  const cancelEmailChange = cancelMutation.mutate;
  const isBannerBusy = resendMutation.isPending || cancelMutation.isPending;
  const bannerProps = useMemo(
    () => ({
      pendingEmail,
      currentEmail,
      onResend: () => {
        if (pendingEmail) resendEmailChange(pendingEmail);
      },
      onCancel: () => cancelEmailChange(),
      isBusy: isBannerBusy,
    }),
    [
      pendingEmail,
      currentEmail,
      isBannerBusy,
      resendEmailChange,
      cancelEmailChange,
    ]
  );

  return {
    submitWithEmail,
    isRequesting: requestMutation.isPending,
    bannerProps,
  };
}

export type EmailChangeBannerProps = ReturnType<
  typeof useEmailChange
>["bannerProps"];
