import { useQuery } from "@tanstack/react-query";
import { reportService } from "@services/report";
import { REPORT_QUERY_KEYS } from "@utils/constants";

export function useReportSchedule(cuid: string) {
  const { data, isLoading } = useQuery({
    queryKey: REPORT_QUERY_KEYS.schedule(cuid),
    queryFn: () => reportService.getSchedule(cuid),
    enabled: !!cuid,
    throwOnError: false,
  });

  return {
    schedule: data?.data ?? null,
    isLoading,
  };
}
