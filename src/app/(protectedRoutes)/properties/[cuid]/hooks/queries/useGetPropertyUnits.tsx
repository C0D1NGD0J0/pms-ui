import { IUnit } from "@interfaces/unit.interface";
import { propertyUnitService } from "@services/index";
import { PROPERTY_QUERY_KEYS } from "@utils/constants";
import {
  UseInfiniteQueryOptions,
  useInfiniteQuery,
  InfiniteData,
} from "@tanstack/react-query";
import {
  NestedQueryParams,
  PaginationResult,
  PaginationQuery,
} from "@interfaces/common.interface";

type PropertyUnitsResponse = {
  items: IUnit[];
  pagination: PaginationResult;
};

export function useGetPropertyUnits(
  cuid: string,
  pid: string,
  pagination: PaginationQuery,
  options?: Partial<
    UseInfiniteQueryOptions<
      PropertyUnitsResponse,
      Error,
      InfiniteData<PropertyUnitsResponse>,
      PropertyUnitsResponse,
      readonly unknown[],
      number
    >
  >
) {
  const params: NestedQueryParams = {
    pagination: {
      ...pagination,
    },
  };

  return useInfiniteQuery<
    PropertyUnitsResponse,
    Error,
    InfiniteData<PropertyUnitsResponse>,
    readonly unknown[],
    number
  >({
    queryKey: PROPERTY_QUERY_KEYS.getPropertyUnits(pid, cuid, params),
    queryFn: async ({ pageParam = 1 }: { pageParam: number }) => {
      const queryParams: NestedQueryParams = {
        pagination: {
          ...pagination,
          page: pageParam,
        },
      };
      const data = await propertyUnitService.getPropertyUnits(
        cuid,
        pid,
        queryParams
      );
      return data;
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage || !lastPage.pagination) return undefined;
      // The API reports the page as currentPage
      const { currentPage, page, totalPages } = lastPage.pagination;
      const loadedPage = currentPage ?? page;
      return loadedPage < totalPages ? loadedPage + 1 : undefined;
    },
    initialPageParam: 1,
    enabled: !!cuid && !!pid,
    ...options,
  });
}
