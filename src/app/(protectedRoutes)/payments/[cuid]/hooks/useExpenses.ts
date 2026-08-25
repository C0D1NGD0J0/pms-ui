import { useCallback, useState } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { expenseService } from "@services/expense";
import { EventTypes } from "@services/events/eventSystem";
import type { CreateExpensePayload } from "@src/interfaces";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

export const EXPENSE_QUERY_KEYS = {
  list: (cuid: string, filters?: object) =>
    ["expenses", cuid, filters] as const,
  base: (cuid: string) => ["expenses", cuid] as const,
};

export function useExpenses(cuid: string) {
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>(
    undefined
  );
  const queryClient = useQueryClient();

  const filters = { page, limit: 20, category: categoryFilter };

  // Invalidate expense list on SSE metrics:update (triggered by expense CRUD events)
  useEvent(
    EventTypes.METRICS_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({
        queryKey: EXPENSE_QUERY_KEYS.base(cuid),
      });
    }, [queryClient, cuid])
  );

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: EXPENSE_QUERY_KEYS.list(cuid, filters),
    queryFn: () => expenseService.listExpenses(cuid, filters),
    enabled: !!cuid,
    throwOnError: false,
  });

  const expenses = data?.data?.items ?? [];
  const pagination = data?.data?.pagination;

  return {
    expenses,
    pagination,
    isLoading: isLoading || (isFetching && expenses.length === 0),
    page,
    categoryFilter,
    setPage,
    setCategoryFilter,
    refetch,
    queryClient,
  };
}

export function useCreateExpense(cuid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateExpensePayload) =>
      expenseService.createExpense(cuid, data),
    onSuccess: async () => {
      await queryClient.refetchQueries({
        queryKey: EXPENSE_QUERY_KEYS.base(cuid),
      });
    },
  });
}
