"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@store/auth.store";
import { vendorService } from "@services/vendors";
import { useMutation } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";

export type PageStatus = "loading" | "pending" | "error";

export function useVendorPayoutSetupLogic(cuid: string, uid: string) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const vuid = user?.vendorInfo?.vuid ?? uid;

  const [status, setStatus] = useState<PageStatus>("loading");
  const [message, setMessage] = useState("");

  const returnParam = searchParams.get("status");

  const syncMutation = useMutation({
    mutationFn: () => vendorService.syncPayoutAccountStatus(cuid, vuid),
    onSuccess: (res) => {
      if (res.data.isSetup) {
        router.replace(`/vendors/${cuid}/${uid}/payments?payoutConfigured=1`);
      } else {
        setStatus("pending");
        setMessage(
          "Your account is still under review. You can check back later."
        );
      }
    },
    onError: () => {
      setStatus("error");
      setMessage("Could not verify your account status. Please try again.");
    },
  });

  const refreshMutation = useMutation({
    mutationFn: async () => {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/vendors/${cuid}/${uid}/payout-setup?status=return`;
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
        setStatus("error");
        setMessage(
          "Failed to resume onboarding. Please go back and try again."
        );
      }
    },
    onError: () => {
      setStatus("error");
      setMessage("Something went wrong. Please go back and try again.");
    },
  });

  useEffect(() => {
    if (returnParam === "return") {
      syncMutation.mutate();
    } else if (returnParam === "refresh") {
      refreshMutation.mutate();
    } else {
      router.replace(`/vendors/${cuid}/${uid}/payments`);
    }
  }, [
    returnParam,
    uid,
    cuid,
    router,
    syncMutation.mutate,
    refreshMutation.mutate,
  ]);

  const handleBackToPayments = () =>
    router.push(`/vendors/${cuid}/${uid}/payments`);

  return {
    status,
    message,
    isError: status === "error",
    handleBackToPayments,
  };
}
