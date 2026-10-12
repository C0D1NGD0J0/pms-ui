"use client";
import React from "react";
import { useTranslations } from "next-intl";

import { Banner } from "./index";

interface EmailChangePendingBannerProps {
  pendingEmail: string | null | undefined;
  currentEmail: string;
  onResend: () => void;
  onCancel: () => void;
  isBusy?: boolean;
}

/** Pre-configured Banner for a login-email change awaiting confirmation (useEmailChange). */
export function EmailChangePendingBanner({
  pendingEmail,
  currentEmail,
  onResend,
  onCancel,
  isBusy = false,
}: EmailChangePendingBannerProps) {
  const t = useTranslations("emailChange");
  if (!pendingEmail) return null;

  return (
    <Banner
      type="warning"
      icon="bx-envelope"
      title={t("pendingTitle", { email: pendingEmail })}
      description={t("pendingDescription", { current: currentEmail })}
      actions={[
        {
          label: t("resend"),
          onClick: onResend,
          variant: "secondary",
          disabled: isBusy,
        },
        {
          label: t("cancel"),
          onClick: onCancel,
          variant: "outline",
          disabled: isBusy,
        },
      ]}
    />
  );
}
