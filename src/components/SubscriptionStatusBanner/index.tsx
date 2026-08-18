"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Banner } from "@components/Banner";
import { SUBSCRIPTION_STATUS, SUBSCRIPTION_UI } from "@utils/constants";

interface SubscriptionStatusBannerProps {
  status: "inactive" | "expired" | "past_due";
  isSuperAdmin: boolean;
  billingUrl: string;
}

export function SubscriptionStatusBanner({
  status,
  isSuperAdmin,
  billingUrl,
}: SubscriptionStatusBannerProps) {
  const router = useRouter();
  const isInactive =
    status === SUBSCRIPTION_STATUS.INACTIVE ||
    status === SUBSCRIPTION_STATUS.EXPIRED;

  if (isInactive) {
    return (
      <Banner
        type="error"
        icon="bx-error-circle"
        title={SUBSCRIPTION_UI.INACTIVE_TITLE}
        description={
          isSuperAdmin
            ? SUBSCRIPTION_UI.INACTIVE_DESCRIPTION
            : "Your organisation's subscription is inactive. Please contact your account owner to reactivate."
        }
        dismissible={false}
        actions={
          isSuperAdmin
            ? [
                {
                  label: SUBSCRIPTION_UI.MANAGE_BILLING_LABEL,
                  onClick: () => router.push(billingUrl),
                  variant: "primary",
                },
              ]
            : []
        }
      />
    );
  }

  // past_due — only shown to non-super-admin roles (super-admin sees DowngradeWarningBanner)
  return (
    <Banner
      type="warning"
      icon="bx-time-five"
      title="Subscription Payment Issue"
      description="Your organisation's subscription has a payment issue. Contact your account owner to resolve it before access is restricted."
      dismissible={false}
    />
  );
}
