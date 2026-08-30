import { reportService } from "@services/report";
import { REPORT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import type { UpsertSchedulePayload } from "@interfaces/report.interface";

export function useReportScheduleMutations(cuid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { mutate: upsertSchedule, isPending: isUpserting } = useMutation({
    mutationFn: (data: UpsertSchedulePayload) =>
      reportService.upsertSchedule(cuid, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: REPORT_QUERY_KEYS.schedule(cuid),
      });
      openNotification("success", "Schedule saved", "Report schedule updated.");
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Failed to save schedule",
        error?.response?.data?.message ||
          error?.message ||
          "Could not save the report schedule."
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
        "Schedule deactivated",
        "The report schedule has been removed."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Failed to deactivate schedule",
        error?.response?.data?.message ||
          error?.message ||
          "Could not deactivate the schedule."
      );
    },
  });

  return { upsertSchedule, isUpserting, deleteSchedule, isDeleting };
}
