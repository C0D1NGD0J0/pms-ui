"use client";

import { vendorService } from "@services/vendors";
import { useMutation } from "@tanstack/react-query";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";

interface UseVendorPayoutActionsProps {
  cuid: string;
  vuid: string;
  uid: string;
}

export function useVendorPayoutActions({
  cuid,
  vuid,
  uid,
}: UseVendorPayoutActionsProps) {
  const { openNotification } = useNotification();
  const { openExternal, ExternalLinkModal } = useExternalLink();

  const initiateOnboardingMutation = useMutation({
    mutationFn: async () => {
      await vendorService.initiatePayoutOnboarding(cuid, vuid);
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/vendors/${cuid}/${uid}/payout-setup?status=onboarding_complete`;
      const refreshUrl = `${origin}/vendors/${cuid}/${uid}/payout-setup?status=refresh`;
      return vendorService.getPayoutOnboardingLink(
        cuid,
        vuid,
        returnUrl,
        refreshUrl
      );
    },
    onSuccess: (linkRes) => {
      if (linkRes.data?.url) {
        window.location.href = linkRes.data.url;
      } else {
        openNotification(
          "error",
          "Setup failed",
          "Failed to generate onboarding link. Please try again."
        );
      }
    },
    onError: () => {
      openNotification(
        "error",
        "Setup failed",
        "Something went wrong. Please try again."
      );
    },
  });

  const openDashboardMutation = useMutation({
    mutationFn: () => vendorService.getPayoutDashboardLink(cuid, vuid),
    onSuccess: (res) => {
      if (res.data?.url) {
        openExternal(res.data.url);
      } else {
        openNotification(
          "error",
          "Dashboard unavailable",
          "Could not open the Stripe dashboard. Please try again."
        );
      }
    },
    onError: () => {
      openNotification(
        "error",
        "Dashboard unavailable",
        "Something went wrong. Please try again."
      );
    },
  });

  return {
    initiateOnboarding: initiateOnboardingMutation.mutate,
    isInitiating: initiateOnboardingMutation.isPending,
    openDashboard: openDashboardMutation.mutate,
    isDashboardLoading: openDashboardMutation.isPending,
    ExternalLinkModal,
  };
}
