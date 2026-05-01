"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Banner } from "@components/Banner";
import { useAuth } from "@store/auth.store";
import { Badge } from "@components/Badge/Badge";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

interface AccountVerificationBannerProps {
  isVerified: boolean;
  gracePeriodExpired: boolean;
  daysRemaining: number | null;
}

export function AccountVerificationBanner({
  isVerified,
  gracePeriodExpired,
  daysRemaining,
}: AccountVerificationBannerProps) {
  const { client } = useAuth();
  const router = useRouter();
  const permissions = useUnifiedPermissions();
  const [isDismissed, setIsDismissed] = useState(false);

  // Don't show banner if account is verified
  if (isVerified || isDismissed) {
    return null;
  }

  const isSuperAdmin = permissions.isSuperAdmin;
  const verificationUrl = `/client/${client?.cuid}/account_settings?activeTab=identification`;

  const handleVerifyClick = () => {
    router.push(verificationUrl);
  };

  // For super-admin: Show detailed warning with countdown and actions
  if (isSuperAdmin) {
    const bannerType = gracePeriodExpired ? "error" : "warning";
    const icon = gracePeriodExpired ? "bx-error-circle" : "bx-info-circle";

    const title = gracePeriodExpired
      ? "Account Verification Required"
      : "Please Verify Your Account";

    const description = gracePeriodExpired ? (
      <>
        Your account verification grace period has expired. You cannot create
        new properties, leases, or invite users until your account is verified.
      </>
    ) : (
      <>
        {daysRemaining !== null && daysRemaining > 0 ? (
          <>
            You have{" "}
            <Badge
              variant="warning"
              text={`${daysRemaining} day${daysRemaining !== 1 ? "s" : ""} remaining`}
            />{" "}
            to verify your account. After that, you won&apos;t be able to create
            new properties, leases, or invite users.
          </>
        ) : (
          <>
            Your grace period ends today. Verify your account to avoid
            restrictions on creating new resources.
          </>
        )}
      </>
    );

    return (
      <Banner
        type={bannerType}
        title={title}
        description={description}
        icon={icon}
        dismissible={!gracePeriodExpired}
        onDismiss={() => setIsDismissed(true)}
        actions={[
          {
            label: "Verify Account",
            onClick: handleVerifyClick,
            variant: "primary",
          },
        ]}
      />
    );
  }

  // For other users: Simple informational banner
  return (
    <Banner
      type="info"
      title="Account in Verification Stage"
      description="This account is pending verification. Please contact your account administrator for more information."
      icon="bx-info-circle"
    />
  );
}
