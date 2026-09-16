import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { reportService } from "@services/report";
import { REPORT_QUERY_KEYS } from "@utils/constants";
import type { IReportMeta } from "@interfaces/report.interface";

export function useReportsList(cuid: string) {
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: REPORT_QUERY_KEYS.listReports(cuid, page),
    queryFn: () => reportService.listReports(cuid, { page, limit: 10 }),
    enabled: !!cuid,
    throwOnError: false,
  });

  const reports = data?.data?.reports ?? [];
  const pagination = data?.data?.pagination;
  const meta: IReportMeta | null = data?.data?.meta ?? null;

  return {
    reports,
    pagination,
    meta,
    isLoading: isLoading || (isFetching && reports.length === 0),
    page,
    setPage,
  };
}
