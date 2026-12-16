"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Banner } from "@components/Banner";
import { useAuth } from "@store/auth.store";
import { Badge } from "@components/Badge/Badge";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

interface AccountVerificationBannerProps {
  isVerified: boolean;
  gracePeriodExpired: boolean;
  daysRemaining: number | null;
  method?: "identity" | "bank_account" | null;
}

export function AccountVerificationBanner({
  isVerified,
  gracePeriodExpired,
  daysRemaining,
  method,
}: AccountVerificationBannerProps) {
  const t = useTranslations("accountVerification.bankAccount");
  const { client } = useAuth();
  const router = useRouter();
  const permissions = useUnifiedPermissions();
  const [isDismissed, setIsDismissed] = useState(false);

  // Don't show banner if account is verified
  if (isVerified || isDismissed) {
    return null;
  }

  const isSuperAdmin = permissions.isSuperAdmin;
  // Paystack has no identity check: adding the payout bank account verifies the account
  const isBankAccountVerification = method === "bank_account";
  const verificationUrl = isBankAccountVerification
    ? `/client/${client?.cuid}/account_settings?activeTab=payment`
    : `/client/${client?.cuid}/account_settings?activeTab=identification`;

  const handleVerifyClick = () => {
    router.push(verificationUrl);
  };

  // For super-admin: Show detailed warning with countdown and actions
  if (isSuperAdmin) {
    const bannerType = gracePeriodExpired ? "error" : "warning";
    const icon = gracePeriodExpired ? "bx-error-circle" : "bx-info-circle";

    const title = isBankAccountVerification
      ? t("title")
      : gracePeriodExpired
        ? "Account Verification Required"
        : "Please Verify Your Account";

    const description = isBankAccountVerification ? (
      gracePeriodExpired ? (
        t("expired")
      ) : (
        t("description", { days: daysRemaining ?? 0 })
      )
    ) : gracePeriodExpired ? (
      <>
        Your verification grace period has expired. Some account features are
        now restricted until verification is complete.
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
            to verify your account. After that, some features may be restricted.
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
            label: isBankAccountVerification ? t("action") : "Verify Account",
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
