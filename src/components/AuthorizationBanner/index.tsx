"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Banner } from "@components/Banner";
import { Badge } from "@components/Badge/Badge";

interface AuthorizationStatus {
  isAuthorized: boolean;
  reason?: string;
  daysUntilExpiry?: number;
}

interface AuthorizationBannerProps {
  authorizationStatus?: AuthorizationStatus | null;
  editUrl?: string;
}

export function AuthorizationBanner({
  authorizationStatus,
  editUrl,
}: AuthorizationBannerProps) {
  const router = useRouter();

  if (!authorizationStatus || authorizationStatus.isAuthorized === undefined) {
    return null;
  }

  const { isAuthorized, reason, daysUntilExpiry } = authorizationStatus;

  // Fully authorized with no upcoming expiry — no banner
  if (isAuthorized && !daysUntilExpiry) return null;

  // Authorized but expiring soon (within 30 days)
  if (isAuthorized && daysUntilExpiry && daysUntilExpiry <= 30) {
    return (
      <Banner
        type="warning"
        icon="bx-time"
        title="Management Authorization Expiring"
        description={
          <>
            Authorization expires in{" "}
            <Badge
              variant="warning"
              text={`${daysUntilExpiry} day${daysUntilExpiry !== 1 ? "s" : ""}`}
            />
            . Renew to avoid disruption to lease and payment operations.
          </>
        }
        actions={
          editUrl
            ? [
                {
                  label: "Renew Authorization",
                  onClick: () => router.push(editUrl),
                  variant: "primary",
                },
              ]
            : undefined
        }
      />
    );
  }

  // Not authorized — expired or inactive
  if (!isAuthorized) {
    return (
      <Banner
        type="error"
        icon="bx-shield-x"
        title="Management Authorization Required"
        description={
          reason ||
          "Management authorization is inactive or expired. Lease creation and rent collection are blocked."
        }
        actions={
          editUrl
            ? [
                {
                  label: "Update Authorization",
                  onClick: () => router.push(editUrl),
                  variant: "primary",
                },
              ]
            : undefined
        }
      />
    );
  }

  return null;
}
