"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { Badge } from "@components/Badge/Badge";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

export type VerificationStatus = "unverified" | "verified" | "rejected";

interface PropertyVerificationBannerProps {
  verificationStatus?: VerificationStatus;
  gracePeriodExpiresAt?: string | null;
  rejectionReason?: string;
  onVerify?: () => void;
  onReject?: () => void;
  onGrantGracePeriod?: () => void;
}

export function PropertyVerificationBanner({
  verificationStatus,
  gracePeriodExpiresAt,
  rejectionReason,
  onVerify,
  onReject,
  onGrantGracePeriod,
}: PropertyVerificationBannerProps) {
  const t = useTranslations("properties.banners.verification");
  const { isManagerOrAbove } = useUnifiedPermissions();

  if (!verificationStatus || verificationStatus === "verified") return null;

  const now = new Date();
  const graceExpiry = gracePeriodExpiresAt
    ? new Date(gracePeriodExpiresAt)
    : null;
  const isGraceActive = graceExpiry && graceExpiry > now;
  const daysRemaining = isGraceActive
    ? Math.ceil((graceExpiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  // Grace period active — info banner with countdown
  if (isGraceActive && daysRemaining !== null) {
    return (
      <Banner
        type="info"
        icon="bx-time"
        title={t("graceTitle")}
        description={
          <>
            {t("graceBefore")}{" "}
            <Badge
              variant="primary"
              text={t("graceDaysRemaining", { days: daysRemaining })}
            />{" "}
            {t("graceAfter")}
          </>
        }
        actions={
          isManagerOrAbove && onVerify
            ? [{ label: t("verifyNow"), onClick: onVerify, variant: "primary" }]
            : undefined
        }
      />
    );
  }

  // Rejected — error banner with reason
  if (verificationStatus === "rejected") {
    return (
      <Banner
        type="error"
        icon="bx-x-circle"
        title={t("rejectedTitle")}
        description={
          rejectionReason
            ? t("rejectedWithReason", { reason: rejectionReason })
            : t("rejectedDesc")
        }
        // The API refuses a grace period once rejected; the way out is verifying
        actions={
          isManagerOrAbove && onVerify
            ? [
                {
                  label: t("verifyProperty"),
                  onClick: onVerify,
                  variant: "primary",
                },
              ]
            : undefined
        }
      />
    );
  }

  // Unverified — warning banner
  // Each action shows when its handler is wired up
  const availableActions = [
    onVerify && {
      label: t("verifyProperty"),
      onClick: onVerify,
      variant: "primary" as const,
    },
    onReject && {
      label: t("reject"),
      onClick: onReject,
      variant: "outline" as const,
    },
    onGrantGracePeriod && {
      label: t("grantGracePeriod"),
      onClick: onGrantGracePeriod,
      variant: "secondary" as const,
    },
  ].filter((action) => !!action);
  const adminActions =
    isManagerOrAbove && availableActions.length > 0
      ? availableActions
      : undefined;

  return (
    <Banner
      type="warning"
      icon="bx-shield-quarter"
      title={t("pendingTitle")}
      description={t("pendingDesc")}
      actions={adminActions}
    />
  );
}
