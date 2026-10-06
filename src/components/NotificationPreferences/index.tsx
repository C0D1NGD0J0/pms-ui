"use client";

import React from "react";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { ListItem } from "@components/ListItem/ListItem";
import { ToggleListItem } from "@components/FormElements";
import { FormSection } from "@components/FormLayout/formSection";
import { usePushNotifications } from "@hooks/usePushNotifications";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useNotificationSettings } from "@hooks/useNotificationSettings";
import { NotificationCategory } from "@interfaces/notificationPreferences.interface";

const CATEGORY_ICONS: Record<NotificationCategory, string> = {
  payments: "bx-credit-card",
  maintenance: "bx-wrench",
  leases: "bx-file",
  propertyUpdates: "bx-building-house",
  approvals: "bx-check-shield",
  guestPasses: "bx-id-card",
  announcements: "bx-bell",
};

/** What always reaches this user regardless of their choices (mirrors the API policy). */
function useRequiredNoticeKeys(): string[] {
  const { isTenant, isSuperAdmin } = useUnifiedPermissions();
  if (isTenant) return ["tenantMoney", "tenantLease", "tenantEntry", "account"];
  if (isSuperAdmin) return ["ownerBilling", "account"];
  return ["account"];
}

/** Editable notification preferences for the signed-in user (any role). */
export function NotificationPreferences() {
  const t = useTranslations("notificationPreferences");
  const { client } = useAuth();
  const requiredKeys = useRequiredNoticeKeys();
  const push = usePushNotifications();
  const { settings, isLoading, updateSettings, setSMSConsent, isUpdatingSMS } =
    useNotificationSettings(client?.cuid ?? "");

  if (isLoading || !settings) return <Loading />;

  const { preferences, categories, sms } = settings;
  const emailOn = preferences.emailNotifications !== false;
  const inAppOn = preferences.inAppNotifications !== false;

  return (
    <div className="notification-preferences">
      <FormSection
        title={t("channels.title")}
        description={t("channels.description")}
      >
        <ToggleListItem
          name="emailNotifications"
          icon="bx-envelope"
          title={t("channels.email")}
          description={t("channels.emailDescription")}
          initialState={emailOn}
          // email or in-app must stay on
          disabled={emailOn && !inAppOn}
          onChange={(value) => updateSettings({ emailNotifications: value })}
        />
        <ToggleListItem
          name="inAppNotifications"
          icon="bx-bell"
          title={t("channels.inApp")}
          description={t("channels.inAppDescription")}
          initialState={inAppOn}
          disabled={inAppOn && !emailOn}
          onChange={(value) => updateSettings({ inAppNotifications: value })}
        />
        <ToggleListItem
          name="smsConsent"
          icon="bx-message-square-dots"
          title={t("channels.sms")}
          description={
            sms.phoneVerified
              ? t("channels.smsDescription")
              : t("channels.smsNeedsVerifiedPhone")
          }
          initialState={sms.consented}
          disabled={!sms.phoneVerified || isUpdatingSMS}
          onChange={(value) => setSMSConsent(value)}
        />
        <ToggleListItem
          name="pushNotifications"
          icon="bx-mobile-alt"
          title={t("channels.push")}
          description={
            push.isSupported
              ? t("channels.pushDescription")
              : t("channels.pushUnsupported")
          }
          initialState={push.isSubscribed}
          disabled={!push.isSupported}
          onChange={(value) => (value ? push.subscribe() : push.unsubscribe())}
        />
      </FormSection>

      <FormSection
        title={t("categories.title")}
        description={t("categories.description")}
      >
        {categories.map((category) => (
          <ToggleListItem
            key={category}
            name={category}
            icon={CATEGORY_ICONS[category]}
            title={t(`categories.${category}.title`)}
            description={t(`categories.${category}.description`)}
            initialState={preferences[category] !== false}
            onChange={(value) => updateSettings({ [category]: value })}
          />
        ))}
      </FormSection>

      <FormSection
        title={t("required.title")}
        description={t("required.description")}
      >
        <ul className="notification-preferences__required">
          {requiredKeys.map((key) => (
            <li key={key}>
              <i className="bx bx-lock-alt" aria-hidden="true" />
              {t(`required.items.${key}`)}
            </li>
          ))}
        </ul>
      </FormSection>
    </div>
  );
}

/** Read-only summary rows for profile view pages (render inside an `.info-list`). */
export function NotificationPreferencesSummary() {
  const t = useTranslations("notificationPreferences");
  const { client } = useAuth();
  const { settings, isLoading } = useNotificationSettings(client?.cuid ?? "");

  if (isLoading || !settings) return <Loading />;

  const { preferences, categories, sms } = settings;
  const onOff = (value: boolean | undefined) =>
    value !== false ? t("enabled") : t("disabled");

  return (
    <>
      <ListItem
        variant="info"
        icon="bx-envelope"
        title={t("channels.email")}
        subtitle={onOff(preferences.emailNotifications)}
      />
      <ListItem
        variant="info"
        icon="bx-bell"
        title={t("channels.inApp")}
        subtitle={onOff(preferences.inAppNotifications)}
      />
      <ListItem
        variant="info"
        icon="bx-message-square-dots"
        title={t("channels.sms")}
        subtitle={sms.consented ? t("enabled") : t("disabled")}
      />
      {categories.map((category) => (
        <ListItem
          key={category}
          variant="info"
          icon={CATEGORY_ICONS[category]}
          title={t(`categories.${category}.title`)}
          subtitle={onOff(preferences[category])}
        />
      ))}
    </>
  );
}
