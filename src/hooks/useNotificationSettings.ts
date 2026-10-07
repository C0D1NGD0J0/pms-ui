"use client";

import { useTranslations } from "next-intl";
import { userService } from "@services/users";
import { useNotification } from "@hooks/useNotification";
import { NOTIFICATION_SETTINGS_KEYS } from "@utils/constants";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  NotificationSettingsUpdate,
  INotificationSettingsView,
} from "@interfaces/notificationPreferences.interface";

/**
 * The signed-in user's notification preferences, the categories their role can
 * change, and SMS status. Toggles save immediately (optimistically — Toggle only
 * shows what it's given) and roll back if the save fails.
 */
export function useNotificationSettings(cuid: string) {
  const t = useTranslations("notificationPreferences");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const queryKey = NOTIFICATION_SETTINGS_KEYS.view(cuid);

  const settingsQuery = useQuery<INotificationSettingsView>({
    queryKey,
    queryFn: () => userService.getNotificationSettings(cuid),
    enabled: !!cuid,
  });

  const showError = (error: any) =>
    openNotification(
      "error",
      t("messages.saveFailedTitle"),
      error?.response?.data?.message ||
        error?.message ||
        t("messages.saveFailed")
    );

  const updateMutation = useMutation({
    mutationFn: (update: NotificationSettingsUpdate) =>
      userService.updateNotificationSettings(cuid, update),
    onMutate: async (update) => {
      await queryClient.cancelQueries({ queryKey });
      const previous =
        queryClient.getQueryData<INotificationSettingsView>(queryKey);
      if (previous) {
        queryClient.setQueryData<INotificationSettingsView>(queryKey, {
          ...previous,
          preferences: { ...previous.preferences, ...update },
        });
      }
      return { previous };
    },
    onError: (error: any, _update, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
      showError(error);
    },
  });

  const smsConsentMutation = useMutation({
    mutationFn: (consented: boolean) =>
      userService.updateSMSConsent(cuid, consented),
    onSuccess: (_result, consented) => {
      openNotification(
        "success",
        consented ? t("messages.smsOnTitle") : t("messages.smsOffTitle"),
        consented ? t("messages.smsOn") : t("messages.smsOff")
      );
    },
    onError: (error: any) => showError(error),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  return {
    settings: settingsQuery.data,
    isLoading: settingsQuery.isLoading,
    updateSettings: updateMutation.mutate,
    setSMSConsent: smsConsentMutation.mutate,
    isUpdatingSMS: smsConsentMutation.isPending,
  };
}
