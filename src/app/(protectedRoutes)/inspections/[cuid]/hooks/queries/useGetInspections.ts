import { useCallback } from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useEvent } from "@hooks/event/useEvent";
import { useTableData } from "@components/Table/hook";
import { useQueryClient } from "@tanstack/react-query";
import { inspectionService } from "@services/inspection";
import { EventTypes } from "@services/events/eventSystem";
import { IInspectionListItem } from "@interfaces/inspection.interface";

export const useGetInspections = (cuid: string) => {
  const queryClient = useQueryClient();

  const fetchInspections = async (params: Record<string, any>) => {
    const res = await inspectionService.listInspections(cuid, {
      page: params.page,
      limit: params.limit,
      type: params.type || undefined,
      status: params.status || undefined,
    });

    const payload = (res as any).data?.data ?? (res as any).data ?? res;
    return {
      items: payload.items ?? [],
      pagination: payload.pagination ?? null,
    };
  };

  const tableData = useTableData<{
    items: IInspectionListItem[];
    pagination: any;
  }>({
    queryKeys: ["inspections", cuid],
    fetchFn: fetchInspections,
    paginationConfig: {
      initialLimit: 10,
    },
  });

  useEvent(
    EventTypes.INSPECTION_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["inspections", cuid] });
    }, [queryClient, cuid])
  );

  const handleSearch = (search: string) => {
    tableData.handleFilterChange("searchTerm", search);
  };

  useTour(TourId.INSPECTIONS, { waitForSelector: ".page-header" });

  return {
    ...tableData,
    inspections: tableData.data?.items || [],
    totalCount: tableData.data?.pagination?.total || 0,
    handleSearch,
  };
};
