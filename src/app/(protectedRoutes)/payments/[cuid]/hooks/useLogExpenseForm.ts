import { useForm } from "@mantine/form";
import React, { useCallback } from "react";
import { expenseService } from "@services/expense";
import { getApiErrorMessage } from "@utils/helpers";
import { dollarsToCents } from "@utils/currencyMapper";
import { zodResolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  defaultLogExpenseValues,
  LogExpenseFormValues,
  logExpenseSchema,
} from "@validations/expense.validations";

const EXPENSE_QUERY_KEYS = {
  list: (cuid: string) => ["expenses", cuid],
};

export const useLogExpenseForm = (
  cuid: string,
  options?: { onSuccess?: () => void }
) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { onSuccess: onSuccessCallback } = options ?? {};

  const form = useForm<LogExpenseFormValues>({
    validate: zodResolver(logExpenseSchema),
    initialValues: { ...defaultLogExpenseValues },
    validateInputOnBlur: true,
  });

  const { mutate: submitExpense, isPending: isSubmitting } = useMutation({
    mutationFn: (values: LogExpenseFormValues) =>
      expenseService.createExpense(cuid, {
        pid: values.pid,
        category: values.category,
        date: values.date,
        amount: dollarsToCents(values.amount),
        description: values.description,
        vendor: values.vendor || undefined,
        paymentMethod: values.paymentMethod,
        notes: values.notes
          ? { html: `<p>${values.notes}</p>`, text: values.notes }
          : undefined,
      }),
    onSuccess: async () => {
      await queryClient.refetchQueries({
        queryKey: EXPENSE_QUERY_KEYS.list(cuid),
      });
      openNotification(
        "success",
        "Expense Logged",
        "The expense has been recorded successfully."
      );
      form.reset();
      onSuccessCallback?.();
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Failed to Log Expense",
        getApiErrorMessage(error, "Failed to log expense. Please try again.")
      );
    },
  });

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const validation = form.validate();
      if (validation.hasErrors) return;
      submitExpense(form.values);
    },
    [form, submitExpense]
  );

  const handleReset = useCallback(() => {
    form.reset();
  }, [form]);

  return {
    form,
    isSubmitting,
    handleSubmit,
    handleReset,
  };
};
