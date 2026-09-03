import { reportService } from "@services/report";
import { REPORT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export function useDeleteReport(cuid: string) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { mutate: deleteReport, isPending: isDeleting } = useMutation({
    mutationFn: (reportId: string) =>
      reportService.deleteReport(cuid, reportId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: REPORT_QUERY_KEYS.listReports(cuid),
      });
      openNotification(
        "success",
        "Report Deleted",
        "The report has been permanently removed."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Delete Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Could not delete the report. Please try again."
      );
    },
  });

  return { deleteReport, isDeleting };
}
