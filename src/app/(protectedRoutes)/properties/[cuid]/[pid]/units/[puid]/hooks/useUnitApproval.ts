"use client";
import { useTranslations } from "next-intl";
import { PROPERTY_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { propertyUnitService } from "@services/propertyUnit";
import { useQueryClient, useMutation } from "@tanstack/react-query";

/**
 * Approve or reject a staff member's pending high-impact unit changes.
 * Errors are left to the caller (PendingChangesReviewModal shows them).
 */
export const useUnitApproval = (cuid: string, pid: string, puid: string) => {
  const queryClient = useQueryClient();
  const { message } = useNotification();
  const t = useTranslations("properties.units.approval");

  const refreshUnit = () => {
    queryClient.invalidateQueries({
      queryKey: PROPERTY_QUERY_KEYS.getPropertyUnitByPuid(pid, cuid, puid),
    });
    // Every page of the unit list
    queryClient.invalidateQueries({
      queryKey: PROPERTY_QUERY_KEYS.getPropertyUnits(pid, cuid).slice(0, 3),
    });
    queryClient.invalidateQueries({ queryKey: ["pending-approvals", cuid] });
  };

  const approveMutation = useMutation({
    mutationFn: (notes?: string) =>
      propertyUnitService.approveUnitChanges(cuid, pid, puid, notes),
    onSuccess: () => {
      message.success(t("approved"));
      refreshUnit();
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (reason: string) =>
      propertyUnitService.rejectUnitChanges(cuid, pid, puid, reason),
    onSuccess: () => {
      message.success(t("rejected"));
      refreshUnit();
    },
  });

  return {
    approveChanges: async (notes?: string) => {
      await approveMutation.mutateAsync(notes);
    },
    rejectChanges: async (reason: string) => {
      await rejectMutation.mutateAsync(reason);
    },
    isReviewing: approveMutation.isPending || rejectMutation.isPending,
  };
};
