import { useAuth } from "@store/auth.store";
import { vendorService } from "@services/vendors";
import { useEffect, useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";

export type PageStatus = "loading" | "pending" | "error";

type PageState = { status: PageStatus; message: string };

export function useVendorPayoutSetupLogic(cuid: string, uid: string) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const hasTriggered = useRef(false);

  const vuid = user?.vendorInfo?.vuid ?? uid;

  const [pageState, setPageState] = useState<PageState>({
    status: "loading",
    message: "",
  });

  const returnParam = searchParams.get("status");

  const syncMutation = useMutation({
    mutationFn: () => vendorService.syncPayoutAccountStatus(cuid, vuid),
    onSuccess: (res) => {
      if (res.data.isSetup) {
        router.replace(`/vendors/${cuid}/${uid}/payments?payoutConfigured=1`);
      } else {
        setPageState({
          status: "pending",
          message:
            "Your account is still under review by Stripe. This can take a few minutes.",
        });
      }
    },
    onError: () => {
      setPageState({
        status: "error",
        message: "Could not verify your account status. Please try again.",
      });
    },
  });

  const refreshMutation = useMutation({
    mutationFn: async () => {
      const origin = window.location.origin;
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
      const url = linkRes.data?.url;
      if (url && url.startsWith("https://connect.stripe.com")) {
        window.location.href = url;
      } else {
        setPageState({
          status: "error",
          message: "Failed to resume onboarding. Please go back and try again.",
        });
      }
    },
    onError: () => {
      setPageState({
        status: "error",
        message: "Something went wrong. Please go back and try again.",
      });
    },
  });

  useEffect(() => {
    if (hasTriggered.current) return;
    hasTriggered.current = true;

    if (returnParam === "onboarding_complete" || returnParam === "return") {
      syncMutation.mutate();
    } else if (returnParam === "refresh") {
      refreshMutation.mutate();
    } else {
      router.replace(`/vendors/${cuid}/${uid}/payments`);
    }
  }, [
    returnParam,
    syncMutation.mutate,
    refreshMutation.mutate,
    router,
    cuid,
    uid,
  ]);

  const handleBackToPayments = () =>
    router.push(`/vendors/${cuid}/${uid}/payments`);

  const handleRetrySync = () => {
    setPageState({ status: "loading", message: "" });
    syncMutation.mutate();
  };

  const handleRetryOnboarding = () => {
    setPageState({ status: "loading", message: "" });
    refreshMutation.mutate();
  };

  return {
    status: pageState.status,
    message: pageState.message,
    isSyncing: syncMutation.isPending || refreshMutation.isPending,
    handleBackToPayments,
    handleRetrySync,
    handleRetryOnboarding,
  };
}
