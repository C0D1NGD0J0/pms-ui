import { useMemo } from "react";
import {
  useInfiniteQuery,
  type QueryKey,
} from "@tanstack/react-query";
import type {
  SearchableSelectOption,
  SearchableSelectGroup,
} from "@components/FormElements";

interface PaginatedResponse<T> {
  items: T[];
  pagination?: any;
}

interface UseInfiniteSelectOptionsConfig<T> {
  queryKey: QueryKey;
  queryFn: (page: number) => Promise<PaginatedResponse<T>>;
  mapToOption: (item: T) => SearchableSelectOption;
  enabled?: boolean;
  pageSize?: number;
  groupBy?: (item: T) => string;
}

export function useInfiniteSelectOptions<T>({
  queryKey,
  queryFn,
  mapToOption,
  enabled = true,
  groupBy,
}: UseInfiniteSelectOptionsConfig<T>) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam = 1 }) => queryFn(pageParam),
    getNextPageParam: (lastPage) => {
      if (!lastPage?.pagination) return undefined;
      const p = lastPage.pagination as Record<string, number>;
      const page = p.currentPage ?? p.page ?? 1;
      const totalPages = p.totalPages ?? 1;
      return page < totalPages ? page + 1 : undefined;
    },
    initialPageParam: 1,
    enabled,
  });

  const allItems = useMemo(
    () => query.data?.pages.flatMap((p) => p.items) ?? [],
    [query.data]
  );

  const options = useMemo(
    () => allItems.map(mapToOption),
    [allItems, mapToOption]
  );

  const groupedOptions = useMemo((): SearchableSelectGroup[] => {
    if (!groupBy) return [];
    const groups = new Map<string, SearchableSelectOption[]>();
    allItems.forEach((item) => {
      const key = groupBy(item);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(mapToOption(item));
    });
    return Array.from(groups, ([label, opts]) => ({ label, options: opts }));
  }, [allItems, groupBy, mapToOption]);

  return {
    options,
    groupedOptions,
    allItems,
    isLoading: query.isLoading,
    hasMore: query.hasNextPage ?? false,
    isLoadingMore: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
  };
}
