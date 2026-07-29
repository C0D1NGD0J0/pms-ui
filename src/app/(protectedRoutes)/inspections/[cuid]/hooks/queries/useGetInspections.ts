import { useTableData } from "@components/Table/hook";
import { inspectionService } from "@services/inspection";
import { IInspection } from "@interfaces/inspection.interface";

export const useGetInspections = (cuid: string) => {
  const fetchInspections = async (params: Record<string, any>) => {
    const res = await inspectionService.listInspections(cuid, {
      page: params.page,
      limit: params.limit,
      type: params.type || undefined,
      status: params.status || undefined,
    });

    // TODO: remove defensive fallback once API response shape is confirmed
    const payload = (res as any).data?.data ?? (res as any).data ?? res;
    return {
      items: payload.inspections ?? payload.items ?? [],
      pagination: payload.pagination ?? null,
    };
  };

  const tableData = useTableData<{
    items: IInspection[];
    pagination: any;
  }>({
    queryKeys: ["inspections", cuid],
    fetchFn: fetchInspections,
    paginationConfig: {
      initialLimit: 10,
    },
  });

  const handleSearch = (search: string) => {
    tableData.handleFilterChange("searchTerm", search);
  };

  return {
    ...tableData,
    inspections: tableData.data?.items || [],
    totalCount: tableData.data?.pagination?.total || 0,
    handleSearch,
  };
};
