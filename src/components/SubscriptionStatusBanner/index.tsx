"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Banner } from "@components/Banner";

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
  const isInactive = status === "inactive" || status === "expired";

  if (isInactive) {
    return (
      <Banner
        type="error"
        icon="bx-error-circle"
        title="Subscription Inactive"
        description={
          isSuperAdmin
            ? "Your subscription is inactive. Some features are disabled. Reactivate your plan to restore full access."
            : "Your organisation's subscription is inactive. Please contact your account owner to reactivate."
        }
        dismissible={false}
        actions={
          isSuperAdmin
            ? [
                {
                  label: "Manage Billing",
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
