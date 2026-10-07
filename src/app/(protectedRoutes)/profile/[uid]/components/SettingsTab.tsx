import React from "react";
import { Theme } from "@interfaces/index";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { authService } from "@services/auth";
import { useTheme } from "@theme/theme.config";
import { useQuery } from "@tanstack/react-query";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout/formSection";
import { ProfileFormValues } from "@validations/profile.validations";
import { NotificationPreferences } from "@components/NotificationPreferences";
import {
  ToggleListItem,
  FormField,
  FormLabel,
  Select,
} from "@components/FormElements";

interface SettingsTabProps {
  profileForm: UseFormReturnType<ProfileFormValues>;
  handleNestedChange: (section: string, field: string, value: any) => void;
  /** Users own their sign-in method, GDPR choices and notification preferences. */
  isOwnProfile?: boolean;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  profileForm,
  handleNestedChange,
  isOwnProfile = false,
}) => {
  const t = useTranslations("profile.settings");
  const tp = useTranslations("profile.policies");
  const tg = useTranslations("profile.gdpr");
  const { setTheme } = useTheme();
  const { client } = useAuth();
  const cuid = client?.cuid || "";

  // Sign-in method is the owner's choice; passkeys are listed for the signed-in user only
  const { data: passkeys } = useQuery({
    queryKey: ["passkeys", cuid],
    queryFn: () => authService.listPasskeys(cuid),
    enabled: !!cuid && isOwnProfile,
  });
  const hasPasskeys = (passkeys?.length ?? 0) > 0;
  const canChoosePasskey =
    hasPasskeys || profileForm.values.settings.loginType === "passkey";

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
          {isOwnProfile && (
            <FormField>
              <FormLabel
                htmlFor="loginType"
                label={t("loginType")}
                tooltip={t("loginTypeHint")}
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
                  {
                    value: "passkey",
                    label: t("loginPasskey"),
                    disabled: !canChoosePasskey,
                  },
                ]}
              />
            </FormField>
          )}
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

      {isOwnProfile && <NotificationPreferences />}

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

      {isOwnProfile && (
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
      )}
    </div>
  );
};
