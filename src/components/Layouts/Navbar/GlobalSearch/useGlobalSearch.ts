"use client";

import { useDebounce } from "@hooks/useDebounce";
import { searchService } from "@services/search";
import { SEARCH_QUERY_KEYS } from "@utils/constants";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export const GLOBAL_SEARCH_MIN_LENGTH = 2;

export function useGlobalSearch(cuid: string, query: string) {
  const debouncedQuery = useDebounce(query.trim(), 300);
  const isSearchable = debouncedQuery.length >= GLOBAL_SEARCH_MIN_LENGTH;

  const { data, isFetching } = useQuery({
    queryKey: SEARCH_QUERY_KEYS.global(cuid, debouncedQuery),
    queryFn: () => searchService.globalSearch(cuid, debouncedQuery),
    enabled: !!cuid && isSearchable,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  return {
    results: isSearchable ? (data?.results ?? []) : [],
    isSearching: isSearchable && isFetching,
    isSearchable,
  };
}
