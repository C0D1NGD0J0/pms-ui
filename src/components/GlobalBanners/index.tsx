"use client";

import React from "react";
import { useEntitlements } from "@hooks/contexts";
import { AccountVerificationBanner } from "@components/AccountVerificationBanner";

export function GlobalBanners() {
  const { verification } = useEntitlements();

  // Show verification banner if account requires verification
  if (verification?.requiresVerification) {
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
