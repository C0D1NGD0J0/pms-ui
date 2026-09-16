import { useTranslations } from "next-intl";
import { reportService } from "@services/report";
import { getApiErrorMessage } from "@utils/helpers";
import { REPORT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { useCallback, useEffect, useState, useRef } from "react";
import { EventTypes, events } from "@services/events/eventSystem";
import type { IReportStatusResponse } from "@interfaces/report.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type { GenerateReportFormValues } from "@validations/report.validations";

export function useGenerateReport(cuid: string) {
  const t = useTranslations("reports.notifications");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const [pollingReportId, setPollingReportId] = useState<string | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Poll for status while a report is generating
  const { data: statusData } = useQuery({
    queryKey: REPORT_QUERY_KEYS.reportStatus(cuid, pollingReportId ?? ""),
    queryFn: () => reportService.getReportStatus(cuid, pollingReportId!),
    enabled: !!pollingReportId,
    refetchInterval: (query) => {
      const status = query.state.data?.data?.status;
      if (status === "completed" || status === "failed") return false;
      return 5000;
    },
    throwOnError: false,
  });

  const reportStatus: IReportStatusResponse | null = statusData?.data ?? null;

  const clearPolling = useCallback(() => {
    setPollingReportId(null);
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;
  }, []);

  // Subscribe to SSE REPORT_READY to refetch list and status instantly
  useEffect(() => {
    if (!pollingReportId) return;

    const unsub = events.subscribe(
      EventTypes.REPORT_READY,
      (data: { reportId?: string }) => {
        if (data?.reportId && data.reportId !== pollingReportId) return;
        queryClient.invalidateQueries({
          queryKey: REPORT_QUERY_KEYS.reportStatus(cuid, pollingReportId),
        });
        queryClient.invalidateQueries({
          queryKey: REPORT_QUERY_KEYS.listReports(cuid),
        });
      }
    );

    unsubscribeRef.current = unsub;
    return () => {
      unsub();
      unsubscribeRef.current = null;
    };
  }, [pollingReportId, cuid, queryClient]);

  // Fire toast notifications on terminal state, then stop polling
  useEffect(() => {
    if (!reportStatus) return;

    if (
      reportStatus.status === "completed" ||
      reportStatus.status === "failed"
    ) {
      queryClient.invalidateQueries({
        queryKey: REPORT_QUERY_KEYS.listReports(cuid),
      });
      clearPolling();

      if (reportStatus.status === "completed") {
        openNotification("success", t("reportReady"), t("reportReadyDesc"));
      } else {
        openNotification(
          "error",
          t("generationFailed"),
          reportStatus.failedReason || t("generationFailedDesc")
        );
      }
    }
  }, [
    reportStatus?.status,
    clearPolling,
    queryClient,
    cuid,
    openNotification,
    t,
  ]);

  const { mutate: generate, isPending: isGenerating } = useMutation({
    mutationFn: (values: GenerateReportFormValues) =>
      reportService.generateReport(cuid, {
        period: values.period,
        startDate: values.period === "custom" ? values.startDate : undefined,
        endDate: values.period === "custom" ? values.endDate : undefined,
        propertyId: values.propertyId,
        sections: ["executive_summary", ...values.sections],
        emailRecipients:
          values.emailRecipients && values.emailRecipients.length > 0
            ? values.emailRecipients
            : undefined,
      }),
    onSuccess: (res) => {
      setPollingReportId(res.data.reportId);
      queryClient.invalidateQueries({
        queryKey: REPORT_QUERY_KEYS.listReports(cuid),
      });
      openNotification("info", t("reportQueued"), t("reportQueuedDesc"));
    },
    onError: (error: any) => {
      openNotification(
        "error",
        t("generateFailed"),
        getApiErrorMessage(error, t("generateFailedDesc"))
      );
    },
  });

  return { generate, isGenerating };
}
