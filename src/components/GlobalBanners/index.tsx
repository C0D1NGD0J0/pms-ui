"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useEntitlements } from "@hooks/contexts";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useOnlineStatus } from "@hooks/useOnlineStatus";
import { subscriptionService } from "@src/services/subscription";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { DowngradeWarningBanner } from "@components/DowngradeWarningBanner";
import { SubscriptionStatusBanner } from "@components/SubscriptionStatusBanner";
import { AccountVerificationBanner } from "@components/AccountVerificationBanner";

export function GlobalBanners() {
  const router = useRouter();
  const isOnline = useOnlineStatus();
  const { verification, status, paymentFlow } = useEntitlements();
  const { user, refreshUser } = useCurrentUser();
  const { isSuperAdmin, isAdmin, isManager, isStaff } = useUnifiedPermissions();
  const [isDowngrading, setIsDowngrading] = useState(false);

  const isPendingPayment = status === "pending_payment";
  const cuid = user?.client?.cuid;

  const isPmRole = isSuperAdmin || isAdmin || isManager || isStaff;
  const billingUrl = `/client/${cuid}/account_settings?activeTab=subscription`;

  // 0. Offline — highest priority, affects everything
  if (!isOnline) {
    return (
      <div className="offline-banner">
        <i className="bx bx-wifi-off" />
        <span>You&apos;re offline — showing cached data</span>
      </div>
    );
  }

  // 1. Subscription inactive/expired — highest priority, shown to all PM roles
  if (isPmRole && (status === "inactive" || status === "expired")) {
    return (
      <SubscriptionStatusBanner
        status={status as "inactive" | "expired"}
        isSuperAdmin={isSuperAdmin}
        billingUrl={billingUrl}
      />
    );
  }

  // 2. Past-due grace period for super-admin (existing downgrade warning)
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

  // 3. Past-due for non-super-admin PM roles (staff/admin/manager see nothing today)
  if (
    !isSuperAdmin &&
    (isAdmin || isManager || isStaff) &&
    status === "past_due"
  ) {
    return (
      <SubscriptionStatusBanner
        status="past_due"
        isSuperAdmin={false}
        billingUrl={billingUrl}
      />
    );
  }

  // 4. Show verification banner only after subscription is active (not during payment onboarding)
  if (verification?.requiresVerification && !isPendingPayment) {
    return (
      <AccountVerificationBanner
        isVerified={verification.isVerified}
        gracePeriodExpired={verification.gracePeriodExpired}
        daysRemaining={verification.daysRemaining}
        method={verification.method}
        status={verification.status}
        lastError={verification.lastError}
      />
    );
  }

  return null;
}
