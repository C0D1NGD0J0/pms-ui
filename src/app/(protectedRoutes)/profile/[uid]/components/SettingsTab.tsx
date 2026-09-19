import React from "react";
import { Theme } from "@interfaces/index";
import { useTranslations } from "next-intl";
import { useTheme } from "@theme/theme.config";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout/formSection";
import { usePushNotifications } from "@hooks/usePushNotifications";
import { ProfileFormValues } from "@validations/profile.validations";
import {
  ToggleListItem,
  FormField,
  FormLabel,
  Select,
} from "@components/FormElements";

interface SettingsTabProps {
  profileForm: UseFormReturnType<ProfileFormValues>;
  handleNestedChange: (section: string, field: string, value: any) => void;
  isPhoneVerified?: boolean;
  smsConsented?: boolean;
  onSMSConsentChange?: (consented: boolean) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  profileForm,
  handleNestedChange,
  isPhoneVerified,
  smsConsented,
  onSMSConsentChange,
}) => {
  const t = useTranslations("profile.settings");
  const tn = useTranslations("profile.notifications");
  const tp = useTranslations("profile.policies");
  const tg = useTranslations("profile.gdpr");
  const { setTheme } = useTheme();
  const {
    isSupported: isPushSupported,
    isSubscribed,
    subscribe,
    unsubscribe,
  } = usePushNotifications();

  return (
    <div className="resource-form">
      <FormSection title={t("appTitle")} description={t("appDescription")}>
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="theme" label={t("theme")} />
            <Select
              id="theme"
              name="theme"
              value={profileForm.values.settings.theme}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                const newTheme = e.target.value as Theme;
                handleNestedChange("settings", "theme", newTheme);
                setTheme(newTheme);
              }}
              options={[
                { value: "light", label: t("themeLight") },
                { value: "dark", label: t("themeDark") },
              ]}
            />
          </FormField>
          <FormField>
            <FormLabel
              htmlFor="loginType"
              label={t("loginType")}
              tooltip="Choose between password, one-time password (OTP), or passkey authentication"
            />
            <Select
              id="loginType"
              name="loginType"
              value={profileForm.values.settings.loginType}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                handleNestedChange("settings", "loginType", e.target.value)
              }
              options={[
                { value: "password", label: t("loginPassword") },
                { value: "otp", label: t("loginOTP") },
              ]}
            />
          </FormField>
        </div>
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="lang" label={t("language")} />
            <Select
              id="lang"
              name="lang"
              value={profileForm.values.settings.lang}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                handleNestedChange("settings", "lang", e.target.value)
              }
              options={[
                { value: "en", label: "English" },
                { value: "fr", label: "Français" },
                { value: "en-nig", label: "English (Nigeria)" },
              ]}
              placeholder={t("languagePlaceholder")}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="timeZone" label={t("timeZone")} />
            <Select
              id="timeZone"
              name="timeZone"
              value={profileForm.values.settings.timeZone}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                handleNestedChange("settings", "timeZone", e.target.value)
              }
              options={[
                { value: "UTC", label: "UTC (Coordinated Universal Time)" },
                {
                  value: "America/New_York",
                  label: "Eastern Time (US & Canada)",
                },
                {
                  value: "America/Chicago",
                  label: "Central Time (US & Canada)",
                },
                {
                  value: "America/Denver",
                  label: "Mountain Time (US & Canada)",
                },
                {
                  value: "America/Los_Angeles",
                  label: "Pacific Time (US & Canada)",
                },
                { value: "America/Toronto", label: "Toronto" },
                { value: "Europe/London", label: "London" },
                { value: "Europe/Paris", label: "Paris" },
                { value: "Europe/Berlin", label: "Berlin" },
                { value: "Asia/Dubai", label: "Dubai" },
                { value: "Asia/Tokyo", label: "Tokyo" },
                { value: "Asia/Shanghai", label: "Shanghai" },
                { value: "Asia/Singapore", label: "Singapore" },
                { value: "Australia/Sydney", label: "Sydney" },
                { value: "Pacific/Auckland", label: "Auckland" },
              ]}
              placeholder={t("timeZonePlaceholder")}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection
        title={tn("sectionTitle")}
        description={tn("sectionDescription")}
      >
        <ToggleListItem
          title={tn("maintenance")}
          description={tn("maintenanceDescription")}
          icon="bx-wrench"
          initialState={true}
          onChange={() => {}}
          name="settings.notifications.maintenance"
          disabled
        />
        <ToggleListItem
          title={tn("payments")}
          description={tn("paymentsDescription")}
          icon="bx-credit-card"
          initialState={true}
          onChange={() => {}}
          name="settings.notifications.payments"
          disabled
        />
        {[
          // v1.2: in-app messaging
          // {
          //   key: "messages",
          //   title: tn("messages"),
          //   description: tn("messagesDescription"),
          //   icon: "bx-message-dots",
          // },
          {
            key: "comments",
            title: tn("comments"),
            description: tn("commentsDescription"),
            icon: "bx-comment",
          },
          {
            key: "announcements",
            title: tn("announcements"),
            description: tn("announcementsDescription"),
            icon: "bx-bell",
          },
          {
            key: "system",
            title: tn("system"),
            description: tn("systemDescription"),
            icon: "bx-cog",
          },
          {
            key: "propertyUpdates",
            title: tn("propertyUpdates"),
            description: tn("propertyUpdatesDescription"),
            icon: "bx-home",
          },
        ].map((item) => (
          <ToggleListItem
            key={item.key}
            title={item.title}
            description={item.description}
            icon={item.icon}
            initialState={
              profileForm.values.settings.notifications[
                item.key as keyof typeof profileForm.values.settings.notifications
              ]
            }
            onChange={(newState) =>
              handleNestedChange("settings.notifications", item.key, newState)
            }
            name={`settings.notifications.${item.key}`}
          />
        ))}
        <ToggleListItem
          title={tn("sms")}
          description={isPhoneVerified ? tn("smsEnabled") : tn("smsDisabled")}
          icon="bx-message-square-dots"
          initialState={smsConsented || false}
          onChange={(newState) => onSMSConsentChange?.(newState)}
          name="smsConsent"
          disabled={!isPhoneVerified}
        />
        <ToggleListItem
          title={tn("push")}
          description={
            isPushSupported ? tn("pushDescription") : tn("pushUnsupported")
          }
          icon="bx-bell"
          initialState={isSubscribed}
          onChange={(enabled) => (enabled ? subscribe() : unsubscribe())}
          name="pushNotifications"
          disabled={!isPushSupported}
        />
      </FormSection>

      <FormSection
        title={tp("sectionTitle")}
        description={tp("sectionDescription")}
      >
        <ToggleListItem
          title={tp("tos")}
          description={tp("tosDescription")}
          icon="bx-file"
          initialState={profileForm.values.policies.tos.accepted}
          onChange={(newState) =>
            handleNestedChange("policies.tos", "accepted", newState)
          }
          name="policies.tos.accepted"
          disabled={profileForm.values.policies.tos.accepted}
        />
        <ToggleListItem
          title={tp("marketing")}
          description={tp("marketingDescription")}
          icon="bx-envelope"
          initialState={profileForm.values.policies.marketing.accepted}
          onChange={(newState) =>
            handleNestedChange("policies.marketing", "accepted", newState)
          }
          name="policies.marketing.accepted"
        />
      </FormSection>

      <FormSection
        title={tg("sectionTitle")}
        description={tg("sectionDescription")}
      >
        <div className="form-fields">
          <FormField>
            <FormLabel
              htmlFor="dataRetentionPolicy"
              label={tg("dataRetention")}
              tooltip="Controls how long your data is retained after account closure"
            />
            <Select
              id="dataRetentionPolicy"
              name="dataRetentionPolicy"
              value={
                profileForm.values.settings.gdprSettings.dataRetentionPolicy
              }
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                handleNestedChange(
                  "settings.gdprSettings",
                  "dataRetentionPolicy",
                  e.target.value
                )
              }
              options={[
                { value: "standard", label: "Standard" },
                { value: "extended", label: "Extended" },
                { value: "minimal", label: "Minimal" },
              ]}
            />
          </FormField>
        </div>

        <ToggleListItem
          title={tg("dataProcessing")}
          description={tg("dataProcessingDescription")}
          icon="bx-shield-check"
          initialState={
            profileForm.values.settings.gdprSettings.dataProcessingConsent
          }
          onChange={(newState) =>
            handleNestedChange(
              "settings.gdprSettings",
              "dataProcessingConsent",
              newState
            )
          }
          name="settings.gdprSettings.dataProcessingConsent"
          disabled={
            profileForm.values.settings.gdprSettings.dataProcessingConsent
          }
        />
      </FormSection>
    </div>
  );
};
