"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ListItem } from "@components/ListItem/ListItem";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { NotificationPreferencesSummary } from "@components/NotificationPreferences";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface SettingsTabProps {
  settings: {
    theme?: string;
    lang?: string;
    timeZone?: string;
    loginType?: string;
    gdprSettings?: { dataProcessingConsent?: boolean };
  };
  policies: {
    tos?: { accepted?: boolean };
    marketing?: { accepted?: boolean };
  };
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  policies,
  settings,
}) => {
  const t = useTranslations("profile.view");
  const ts = useTranslations("profile.settings");
  const tp = useTranslations("profile.policies");
  // Preferences belong to the signed-in user — only a tenant sees their own here
  const { isTenant } = useUnifiedPermissions();

  const settingsItems = [
    {
      icon: "bx-palette",
      label: ts("theme"),
      value: settings.theme
        ? settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)
        : "N/A",
    },
    { icon: "bx-world", label: ts("language"), value: settings.lang ?? "N/A" },
    {
      icon: "bx-time",
      label: ts("timeZone"),
      value: settings.timeZone ?? "N/A",
    },
    {
      icon: "bx-key",
      label: ts("loginType"),
      value: settings.loginType ?? "N/A",
    },
    {
      icon: "bx-shield-alt",
      label: t("gdprConsent"),
      value: settings.gdprSettings?.dataProcessingConsent
        ? t("granted")
        : t("notGranted"),
    },
    {
      icon: "bx-file",
      label: tp("tos"),
      value: policies.tos?.accepted ? t("accepted") : t("notAccepted"),
    },
    {
      icon: "bx-envelope",
      label: t("marketingEmails"),
      value: policies.marketing?.accepted ? t("optedIn") : t("optedOut"),
    },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: t("accountSettings") }} />
        <PanelContent>
          <div className="info-list">
            {settingsItems.map((item) => (
              <ListItem
                key={item.icon}
                variant="info"
                icon={item.icon}
                title={item.label}
                subtitle={item.value || "N/A"}
              />
            ))}
          </div>
        </PanelContent>
      </Panel>

      {isTenant && (
        <Panel>
          <PanelHeader header={{ title: t("notificationPreferences") }} />
          <PanelContent>
            <div className="info-list">
              <NotificationPreferencesSummary />
            </div>
          </PanelContent>
        </Panel>
      )}
    </PanelsWrapper>
  );
};
