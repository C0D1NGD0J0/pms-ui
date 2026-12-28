"use client";

import storage from "@utils/storage";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Banner } from "@components/Banner";
import { useAuth } from "@store/auth.store";
import React, { useEffect, useState } from "react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type { IdentitySessionStatus } from "@interfaces/client.interface";

interface AccountVerificationBannerProps {
  isVerified: boolean;
  gracePeriodExpired: boolean;
  daysRemaining: number | null;
  method?: "identity" | "bank_account" | null;
  /** Where the identity check is: processing while Stripe reviews the document */
  status?: IdentitySessionStatus | null;
  /** Why the last identity check failed (Stripe's last_error.code) */
  lastError?: string | null;
}

/** A dismissed banner stays closed for the browser session, until the verification state changes */
const dismissKey = (cuid: string | undefined, state: string) =>
  `verification-banner-dismissed-${cuid}-${state}`;

/**
 * Floats at the bottom of the screen, so it can be read and closed from anywhere on the page.
 * Says what to verify, what is unavailable until then and when properties and invitations pause.
 */
export function AccountVerificationBanner({
  isVerified,
  gracePeriodExpired,
  daysRemaining,
  method,
  status,
  lastError,
}: AccountVerificationBannerProps) {
  const t = useTranslations("accountVerification.banner");
  const tReasons = useTranslations("accountVerification.identity.reasons");
  const tBank = useTranslations("accountVerification.bankAccount");
  const { client } = useAuth();
  const router = useRouter();
  const { isSuperAdmin } = useUnifiedPermissions();

  // Paystack has no identity check: adding the payout bank account verifies the account
  const isBankAccountVerification = method === "bank_account";
  const state = isBankAccountVerification
    ? "bank"
    : gracePeriodExpired
      ? "expired"
      : (status ?? "none");
  const storageKey = dismissKey(client?.cuid, state);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  // Read after mount, not during render: the server can't see session storage, so reading it
  // while rendering would make the first client render differ from the server's
  useEffect(() => {
    setDismissedKey(
      storage.get<boolean>(storageKey, "session") === true ? storageKey : null
    );
  }, [storageKey]);

  if (isVerified || dismissedKey === storageKey) {
    return null;
  }

  // An expired grace period blocks work: that banner can't be closed
  const canDismiss = !gracePeriodExpired;
  const handleDismiss = () => {
    storage.set(storageKey, true, "session");
    setDismissedKey(storageKey);
  };

  const goToVerification = () =>
    router.push(
      `/client/${client?.cuid}/account_settings?activeTab=${isBankAccountVerification ? "payment" : "profile"}`
    );

  const deadlineLine =
    daysRemaining !== null && daysRemaining > 0
      ? t("deadline", { days: daysRemaining })
      : t("deadlineToday");

  const floating = (banner: React.ReactNode) => (
    <div className="floating-banner">{banner}</div>
  );

  // Staff can't verify the account: tell them why features are missing and who can fix it
  if (!isSuperAdmin) {
    return floating(
      <Banner
        type="info"
        title={t("teamTitle")}
        description={t("team")}
        icon="bx-info-circle"
        dismissible
        onDismiss={handleDismiss}
      />
    );
  }

  if (isBankAccountVerification) {
    return floating(
      <Banner
        type={gracePeriodExpired ? "error" : "warning"}
        title={gracePeriodExpired ? t("expiredTitle") : tBank("title")}
        description={
          <>
            <p>{t("bankWhat")}</p>
            <p>
              {t("lockedNow")}{" "}
              {gracePeriodExpired ? t("expired") : deadlineLine}
            </p>
          </>
        }
        icon={gracePeriodExpired ? "bx-error-circle" : "bx-building-house"}
        dismissible={canDismiss}
        onDismiss={handleDismiss}
        actions={[
          {
            label: tBank("action"),
            onClick: goToVerification,
            variant: "primary",
          },
        ]}
      />
    );
  }

  // The document is in: nothing to do but wait for Stripe
  if (status === "processing") {
    return floating(
      <Banner
        type="info"
        title={t("processingTitle")}
        description={t("processing")}
        icon="bx-time-five"
        dismissible
        onDismiss={handleDismiss}
      />
    );
  }

  const failed = status === "requires_input";
  // Abandoned before the ID was submitted: say so, rather than "verify" as if never begun
  const canceled = status === "canceled";
  const started = status === "created";
  const reasonKey =
    lastError && tReasons.has(lastError) ? lastError : "default";

  const title = failed
    ? t("failedTitle")
    : gracePeriodExpired
      ? t("expiredTitle")
      : canceled
        ? t("canceledTitle")
        : started
          ? t("startedTitle")
          : t("identityTitle");
  const firstLine = failed
    ? tReasons(reasonKey)
    : canceled
      ? t("canceled")
      : started
        ? t("started")
        : t("identityWhat");
  const actionLabel = failed
    ? t("tryAgain")
    : canceled
      ? t("startAgain")
      : started
        ? t("continue")
        : t("verify");

  return floating(
    <Banner
      type={gracePeriodExpired || failed ? "error" : "warning"}
      title={title}
      description={
        <>
          <p>{firstLine}</p>
          <p>
            {t("lockedNow")} {gracePeriodExpired ? t("expired") : deadlineLine}
          </p>
        </>
      }
      icon={failed || gracePeriodExpired ? "bx-error-circle" : "bx-id-card"}
      dismissible={canDismiss}
      onDismiss={handleDismiss}
      actions={[
        {
          label: actionLabel,
          onClick: goToVerification,
          variant: "primary",
        },
      ]}
    />
  );
}
