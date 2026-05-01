"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useEntitlements } from "@hooks/contexts";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { subscriptionService } from "@src/services/subscription";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { DowngradeWarningBanner } from "@components/DowngradeWarningBanner";
import { AccountVerificationBanner } from "@components/AccountVerificationBanner";

export function GlobalBanners() {
  const router = useRouter();
  const { verification, status } = useEntitlements();
  const { user, refreshUser } = useCurrentUser();
  const { isSuperAdmin } = useUnifiedPermissions();
  const [isDowngrading, setIsDowngrading] = useState(false);

  const isPendingPayment = status === "pending_payment";
  const paymentFlow = user?.subscription?.paymentFlow;
  const cuid = user?.client?.cuid;

  const showDowngradeBanner =
    isSuperAdmin &&
    !!cuid &&
    paymentFlow?.requiresPayment === true &&
    !!paymentFlow.gracePeriodEndsAt &&
    (paymentFlow.reason === "past_due" ||
      paymentFlow.reason === "grace_period");

  const handlePayNow = () => {
    router.push("/subscription/onboarding");
  };

  const handleConfirmDowngrade = async () => {
    if (!cuid) return;
    setIsDowngrading(true);
    try {
      await subscriptionService.downgradeToEssential(cuid);
      await refreshUser();
    } finally {
      setIsDowngrading(false);
    }
  };

  if (showDowngradeBanner) {
    return (
      <DowngradeWarningBanner
        pendingDowngradeAt={paymentFlow!.gracePeriodEndsAt!}
        currentPlanName={user!.subscription!.plan.name}
        cuid={cuid!}
        onPayNow={handlePayNow}
        onConfirmDowngrade={handleConfirmDowngrade}
        isDowngrading={isDowngrading}
      />
    );
  }

  // Show verification banner only after subscription is active (not during payment onboarding)
  if (verification?.requiresVerification && !isPendingPayment) {
    return (
      <AccountVerificationBanner
        isVerified={verification.isVerified}
        gracePeriodExpired={verification.gracePeriodExpired}
        daysRemaining={verification.daysRemaining}
      />
    );
  }

  return null;
}
