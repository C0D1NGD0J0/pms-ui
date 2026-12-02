"use client";

import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const bankFormPath = `/vendors/${cuid}/${uid}/account?tab=payout`;

  const initiateOnboardingMutation = useMutation({
    mutationFn: async () => {
      // Nigerian clients pay vendors by bank transfer: the vendor adds a bank account instead
      const setup = await vendorService.getPayoutAccount(cuid, vuid);
      if (setup?.data?.provider === "paystack") {
        return { bankForm: true as const };
      }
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
      if ("bankForm" in linkRes) {
        router.push(bankFormPath);
        return;
      }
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
