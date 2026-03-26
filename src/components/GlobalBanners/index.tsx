"use client";

import React from "react";
import { useEntitlements } from "@hooks/contexts";
import { AccountVerificationBanner } from "@components/AccountVerificationBanner";

export function GlobalBanners() {
  const { verification, status } = useEntitlements();
  const isPendingPayment = status === "pending_payment";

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

  // Add other global banners here in the future
  return null;
}
