import { useTranslations } from "next-intl";
import { reportService } from "@services/report";
import { REPORT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import type { UpsertSchedulePayload } from "@interfaces/report.interface";

export function useReportScheduleMutations(cuid: string) {
  const t = useTranslations("reports.notifications");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { mutate: upsertSchedule, isPending: isUpserting } = useMutation({
    mutationFn: (data: UpsertSchedulePayload) =>
      reportService.upsertSchedule(cuid, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: REPORT_QUERY_KEYS.schedule(cuid),
      });
      openNotification("success", t("scheduleSaved"), t("scheduleSavedDesc"));
    },
    onError: (error: any) => {
      openNotification(
        "error",
        t("scheduleFailedSave"),
        error?.response?.data?.message ||
          error?.message ||
          t("scheduleFailedSaveDesc")
      );
    },
  });

  const { mutate: deleteSchedule, isPending: isDeleting } = useMutation({
    mutationFn: () => reportService.deleteSchedule(cuid),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: REPORT_QUERY_KEYS.schedule(cuid),
      });
      openNotification(
        "success",
        t("scheduleDeactivated"),
        t("scheduleDeactivatedDesc")
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        t("scheduleFailedDeactivate"),
        error?.response?.data?.message ||
          error?.message ||
          t("scheduleFailedDeactivateDesc")
      );
    },
  });

  return { upsertSchedule, isUpserting, deleteSchedule, isDeleting };
}
