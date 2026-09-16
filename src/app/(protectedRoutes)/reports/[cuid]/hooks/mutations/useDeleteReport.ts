import { useTranslations } from "next-intl";
import { reportService } from "@services/report";
import { getApiErrorMessage } from "@utils/helpers";
import { REPORT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export function useDeleteReport(cuid: string) {
  const t = useTranslations("reports.notifications");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { mutate: deleteReport, isPending: isDeleting } = useMutation({
    mutationFn: (reportId: string) =>
      reportService.deleteReport(cuid, reportId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: REPORT_QUERY_KEYS.listReports(cuid),
      });
      openNotification("success", t("deleteSuccess"), t("deleteSuccessDesc"));
    },
    onError: (error: any) => {
      openNotification(
        "error",
        t("deleteFailed"),
        getApiErrorMessage(error, t("deleteFailedDesc"))
      );
    },
  });

  return { deleteReport, isDeleting };
}
