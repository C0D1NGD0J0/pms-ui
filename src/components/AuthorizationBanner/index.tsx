"use client";

import React from "react";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("properties.banners.authorization");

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
        title={t("expiringTitle")}
        description={
          <>
            {t("expiringBefore")}{" "}
            <Badge
              variant="warning"
              text={t("expiringDays", { days: daysUntilExpiry })}
            />
            {t("expiringAfter")}
          </>
        }
        actions={
          editUrl
            ? [
                {
                  label: t("renew"),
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
        title={t("requiredTitle")}
        description={reason || t("requiredDesc")}
        actions={
          editUrl
            ? [
                {
                  label: t("update"),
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
