import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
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

  const properties = tableData.data?.items || [];
  const totalCount = tableData.data?.pagination.total || 0;

  useTour(TourId.PROPERTIES, { waitForSelector: ".page-header" });

  return {
    ...tableData,
    filterOptions: PROPERTY_SORT_OPTIONS,
    properties,
    totalCount,
    handleSearch,
  };
};
