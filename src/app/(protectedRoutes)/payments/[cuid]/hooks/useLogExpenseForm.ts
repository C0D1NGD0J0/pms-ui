import { useForm } from "@mantine/form";
import { expenseService } from "@services/expense";
import { getApiErrorMessage } from "@utils/helpers";
import React, { useCallback, useState } from "react";
import { dollarsToCents } from "@utils/currencyMapper";
import { zod4Resolver } from "mantine-form-zod-resolver";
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

  // Optional; uploaded to the expense right after it's created
  const [receiptFile, setReceiptFile] = useState<File | null>(null);

  const form = useForm<LogExpenseFormValues>({
    validate: zod4Resolver(logExpenseSchema),
    initialValues: { ...defaultLogExpenseValues },
    validateInputOnBlur: true,
  });

  const { mutate: submitExpense, isPending: isSubmitting } = useMutation({
    mutationFn: async (values: LogExpenseFormValues) => {
      const created = await expenseService.createExpense(cuid, {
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
      });

      const expuid = created?.data?.expuid;
      if (!receiptFile || !expuid) return { receiptFailed: false };
      try {
        await expenseService.attachReceipt(cuid, expuid, receiptFile);
        return { receiptFailed: false };
      } catch {
        // The expense is saved; only the receipt needs another try
        return { receiptFailed: true };
      }
    },
    onSuccess: async ({ receiptFailed }) => {
      await queryClient.refetchQueries({
        queryKey: EXPENSE_QUERY_KEYS.list(cuid),
      });
      if (receiptFailed) {
        openNotification(
          "warning",
          "Expense Logged Without Receipt",
          "The expense was saved, but the receipt didn't upload. Attach it from the expense's page."
        );
      } else {
        openNotification(
          "success",
          "Expense Logged",
          "The expense has been recorded successfully."
        );
      }
      form.reset();
      setReceiptFile(null);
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
    setReceiptFile(null);
  }, [form]);

  return {
    form,
    isSubmitting,
    handleSubmit,
    handleReset,
    receiptFile,
    setReceiptFile,
  };
};
