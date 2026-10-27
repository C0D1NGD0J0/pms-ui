"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { expenseService } from "@services/expense";
import type { ExpenseItem } from "@src/interfaces";
import { getApiErrorMessage } from "@utils/helpers";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

import { EXPENSE_QUERY_KEYS } from "../../../hooks/useExpenses";

interface ExpenseDetailLogicParams {
  params: Promise<{ cuid: string; expuid: string }>;
}

const formatCategory = (cat: string) =>
  cat.charAt(0).toUpperCase() + cat.slice(1).replace(/_/g, " ");

export { formatCategory };

export function useExpenseDetailLogic({ params }: ExpenseDetailLogicParams) {
  const { cuid, expuid } = React.use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const permission = useUnifiedPermissions();
  const { openNotification } = useNotification();
  const { openExternal, ExternalLinkModal } = useExternalLink();

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  const detailQueryKey = ["expense", cuid, expuid] as const;

  // ── Fetch ────────────────────────────────────────────────────────────────

  const { data, isLoading } = useQuery({
    queryKey: detailQueryKey,
    queryFn: async () => {
      const res = await expenseService.getExpense(cuid, expuid);
      return res?.data ?? null;
    },
    enabled: !!cuid && !!expuid,
  });

  const expense: ExpenseItem | null = data ?? null;

  // ── Delete mutation ──────────────────────────────────────────────────────

  const { mutateAsync: deleteExpense, isPending: isDeleting } = useMutation({
    mutationFn: () => expenseService.deleteExpense(cuid, expuid),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: EXPENSE_QUERY_KEYS.base(cuid),
      });
      openNotification(
        "success",
        "Expense Deleted",
        "Expense has been deleted."
      );
      router.push(`/payments/${cuid}`);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Delete Failed",
        getApiErrorMessage(error, "Failed to delete expense.")
      );
    },
  });

  // ── Receipt upload ───────────────────────────────────────────────────────

  const { mutate: attachReceipt, isPending: isUploadingReceipt } = useMutation({
    mutationFn: (file: File) =>
      expenseService.attachReceipt(cuid, expuid, file),
    onSuccess: async () => {
      setShowReceiptModal(false);
      await queryClient.invalidateQueries({ queryKey: detailQueryKey });
      openNotification(
        "success",
        "Receipt Attached",
        "The receipt is saved on this expense."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Upload Failed",
        getApiErrorMessage(error, "Failed to upload the receipt.")
      );
    },
  });

  const handleReceiptFileError = (message: string) =>
    openNotification("error", "Invalid File", message);

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleBack = () => router.push(`/payments/${cuid}`);
  const handleDelete = async () => {
    await deleteExpense();
  };
  const handleViewReceipt = () => {
    if (expense?.receipt?.url) openExternal(expense.receipt.url);
  };

  // ── Permissions ──────────────────────────────────────────────────────────

  const canEdit = permission.canEditExpense();
  const canDelete = permission.canDeleteExpense();
  const hasReceipt = !!expense?.receipt?.url;

  const breadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Payments", href: `/payments/${cuid}` },
    { title: expense?.description || "Expense Detail" },
  ];

  return {
    cuid,
    expuid,
    expense,
    isLoading,
    isDeleting,
    showEditModal,
    setShowEditModal,
    showDeleteConfirm,
    setShowDeleteConfirm,
    breadcrumbItems,
    canEdit,
    canDelete,
    hasReceipt,
    handleBack,
    handleDelete,
    handleViewReceipt,
    showReceiptModal,
    setShowReceiptModal,
    attachReceipt,
    isUploadingReceipt,
    handleReceiptFileError,
    ExternalLinkModal,
  };
}
