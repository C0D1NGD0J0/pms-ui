"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { leaseService } from "@services/lease";
import { useNotification } from "@hooks/useNotification";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { PAYMENT_QUERY_KEYS, LEASE_QUERY_KEYS } from "@utils/constants";
import type { ManualActivationPayload } from "@interfaces/lease.interface";
import type { DecideRenewalRequestPayload } from "@interfaces/offboarding.interface";
import {
  useQueryClient,
  useMutation,
  QueryClient,
} from "@tanstack/react-query";

const invalidateLeaseQueries = (
  queryClient: QueryClient,
  cuid: string,
  luid: string
) => {
  queryClient.invalidateQueries({
    queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
  });
  // Prefixes so every filtered list / stats variant refetches
  queryClient.invalidateQueries({
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid).slice(0, 2),
  });
  queryClient.invalidateQueries({
    queryKey: LEASE_QUERY_KEYS.getLeaseStats(cuid).slice(0, 2),
  });
};

interface LeaseMutationOptions {
  cuid: string;
  luid: string;
  onSuccess?: () => void;
}

export function useManualActivationMutation({
  cuid,
  luid,
  onSuccess,
}: LeaseMutationOptions) {
  const t = useTranslations("leases.modals.manualActivation");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  return useMutation({
    mutationFn: (payload: ManualActivationPayload) =>
      leaseService.manuallyActivateLease(cuid, luid, payload),
    onSuccess: () => {
      invalidateLeaseQueries(queryClient, cuid, luid);
      // Activation creates the lease's first charges
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getLeasePayments(cuid, luid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      openNotification("success", t("successTitle"), t("successMessage"));
      onSuccess?.();
    },
    onError: (error) => handleMutationError(error, t("errorFallback")),
  });
}

export function useRenewalDecisionMutation({
  cuid,
  luid,
  onSuccess,
}: LeaseMutationOptions) {
  const t = useTranslations("leases.modals.renewalReview");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  return useMutation({
    mutationFn: (payload: DecideRenewalRequestPayload) =>
      leaseService.decideRenewalRequest(cuid, luid, payload),
    onSuccess: (response, payload) => {
      invalidateLeaseQueries(queryClient, cuid, luid);
      queryClient.invalidateQueries({
        queryKey: LEASE_QUERY_KEYS.getPendingRenewalRequests(cuid),
      });

      if (!payload.approved) {
        openNotification("success", t("rejectedTitle"), t("rejectedMessage"));
        onSuccess?.();
        return;
      }

      openNotification("success", t("approvedTitle"), t("approvedMessage"));
      onSuccess?.();
      const renewalLuid = response?.data?.renewalLuid;
      if (renewalLuid) router.push(`/leases/${cuid}/${renewalLuid}`);
    },
    onError: (error) => handleMutationError(error, t("errorFallback")),
  });
}
