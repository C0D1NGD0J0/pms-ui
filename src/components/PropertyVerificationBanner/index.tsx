"use client";

import React from "react";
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
        title="Verification Grace Period Active"
        description={
          <>
            This property has a temporary grace period.{" "}
            <Badge
              variant="primary"
              text={`${daysRemaining} day${daysRemaining !== 1 ? "s" : ""} remaining`}
            />{" "}
            to complete ownership verification.
          </>
        }
        actions={
          isManagerOrAbove && onVerify
            ? [{ label: "Verify Now", onClick: onVerify, variant: "primary" }]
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
        title="Ownership Verification Rejected"
        description={
          rejectionReason
            ? `Reason: ${rejectionReason}. Upload corrected documents and re-submit for verification.`
            : "Ownership verification was rejected. Upload corrected documents and re-submit."
        }
        actions={
          isManagerOrAbove && onGrantGracePeriod
            ? [
                {
                  label: "Grant Grace Period",
                  onClick: onGrantGracePeriod,
                  variant: "secondary",
                },
              ]
            : undefined
        }
      />
    );
  }

  // Unverified — warning banner
  const adminActions =
    isManagerOrAbove && onVerify && onReject && onGrantGracePeriod
      ? [
          {
            label: "Verify Property",
            onClick: onVerify,
            variant: "primary" as const,
          },
          {
            label: "Reject",
            onClick: onReject,
            variant: "outline" as const,
          },
          {
            label: "Grant Grace Period",
            onClick: onGrantGracePeriod,
            variant: "secondary" as const,
          },
        ]
      : undefined;

  return (
    <Banner
      type="warning"
      icon="bx-shield-quarter"
      title="Pending Ownership Verification"
      description="This property is pending ownership verification. Leases and payments cannot be created until the property is verified."
      actions={adminActions}
    />
  );
}
