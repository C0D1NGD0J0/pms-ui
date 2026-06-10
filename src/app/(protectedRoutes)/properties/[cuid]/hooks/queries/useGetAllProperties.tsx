import { propertyService } from "@services/property";
import { useTableData } from "@components/Table/hook";
import { PROPERTY_SORT_OPTIONS, CLIENT_QUERY_KEYS } from "@utils/constants";

export const useGetAllProperties = (cuid: string) => {
  const fetchProperties = async (params: any) => {
    const queryParams = {
      pagination: {
        page: params.page || 1,
        limit: params.limit || 10,
        ...(params.sortBy && { sortBy: params.sortBy }),
        ...(params.order && { order: params.order }),
      },
      filter: {
        ...(params.searchTerm && { searchTerm: params.searchTerm }),
      },
    };
    return await propertyService.getClientProperties(cuid, queryParams);
  };

  const tableData = useTableData({
    queryKeys: CLIENT_QUERY_KEYS.getClientProperties(cuid),
    fetchFn: fetchProperties,
    paginationConfig: {
      initialLimit: 5,
    },
  });

  const handleSearch = (search: string) => {
    tableData.handleFilterChange("searchTerm", search);
  };

  return {
    ...tableData,
    filterOptions: PROPERTY_SORT_OPTIONS,
    properties: tableData.data?.items || [],
    totalCount: tableData.data?.pagination.total || 0,
    handleSearch,
  };
};
