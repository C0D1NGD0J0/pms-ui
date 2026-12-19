"use client";

import { useMemo, use } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { leaseService } from "@services/lease";
import { useNotification } from "@hooks/useNotification";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { LeaseFormValues } from "@interfaces/lease.interface";
import { LEASE_QUERY_KEYS, LEASE_STATUS } from "@utils/constants";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  useGetRenewalFormData,
  useGetLeaseByLuid,
  useLeaseRenewal,
} from "@leases/hooks";
import {
  buildLeaseRenewalPayload,
  LeaseValidationResult,
  canRenewLease,
} from "@utils/leaseHelpers";

interface UseLeaseRenewalLogicProps {
  params: Promise<{
    cuid: string;
    luid: string;
  }>;
}

export function useLeaseRenewalLogic({ params }: UseLeaseRenewalLogicProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("leases.renewal");
  const { cuid, luid } = use(params);
  const { currentRole } = useUnifiedPermissions();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const {
    data: renewalResponse,
    isLoading: isLoadingRenewal,
    isError: isRenewalError,
  } = useGetRenewalFormData(cuid, luid);

  // The lease as it is now, for the "current" side of the renewal summary
  const { data: currentLeaseResponse } = useGetLeaseByLuid(cuid, luid, false);

  const renewalMutation = useLeaseRenewal(cuid, luid);

  const renewalMetadata = renewalResponse?.renewalMetadata;
  const renewalInitialValues = renewalResponse || null;

  // `status` is the source lease's. An active lease ("Proceed to Renewal") creates its renewal
  // here; an existing draft renewal can't be edited, only reviewed and approved for signature
  const isDraftRenewal =
    renewalInitialValues?.status === LEASE_STATUS.DRAFT_RENEWAL;

  // The form is prefilled from the renewal form data, so it already holds the lease's public ids
  const handleCreateRenewal = async (values: LeaseFormValues) => {
    try {
      const result = await renewalMutation.mutateAsync(
        buildLeaseRenewalPayload(values)
      );
      if (result.data?.luid) {
        router.push(`/leases/${cuid}/${result.data.luid}`);
      }
    } catch {
      // Error already handled by useLeaseRenewal mutation onError
    }
  };

  const approveRenewalMutation = useMutation({
    mutationFn: () => leaseService.approveLease(cuid, luid),
    onSuccess: async () => {
      // The lease leaves draft_renewal, so the detail page stops redirecting back here
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
        }),
        queryClient.invalidateQueries({
          queryKey: LEASE_QUERY_KEYS.getRenewalFormData(cuid, luid),
        }),
      ]);
      openNotification("success", t("approvedTitle"), t("approvedMessage"));
      router.push(`/leases/${cuid}/${luid}`);
    },
    onError: (error) => handleMutationError(error, t("approveFailed")),
  });

  const handleApproveRenewal = async () => {
    try {
      await approveRenewalMutation.mutateAsync();
    } catch {
      // Error already handled by the mutation's onError
    }
  };

  const handleCancel = () => {
    router.push(`/leases/${cuid}/${luid}`);
  };

  const validationResult: LeaseValidationResult = useMemo(() => {
    return renewalInitialValues
      ? canRenewLease(renewalInitialValues, currentRole)
      : {
          canProceed: false,
          reason: "No renewal data available",
          action: "error",
        };
  }, [renewalInitialValues, currentRole]);

  const renewalWindowInfo = renewalMetadata
    ? {
        daysUntilExpiry: renewalMetadata.daysUntilExpiry,
        renewalWindowDays: renewalMetadata.renewalWindowDays,
      }
    : null;

  const rentGuideline = renewalResponse?.rentGuideline ?? null;

  return {
    cuid,
    luid,
    renewalInitialValues,
    currentLease: currentLeaseResponse?.lease ?? null,
    isLoadingLease: isLoadingRenewal,
    isLeaseError: isRenewalError,
    isSubmitting: renewalMutation.isPending || approveRenewalMutation.isPending,
    isDraftRenewal,
    validationResult,
    renewalWindowInfo,
    rentGuideline,
    handleCreateRenewal,
    handleApproveRenewal,
    handleCancel,
  };
}
