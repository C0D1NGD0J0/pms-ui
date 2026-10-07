"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ListItem } from "@components/ListItem/ListItem";
import { NotificationPreferences } from "@components/NotificationPreferences";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface SettingsTabProps {
  preferences: {
    theme?: string;
    lang?: string;
    timezone?: string;
  };
  gdpr?: { dataProcessingConsent?: boolean };
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  preferences,
  gdpr,
}) => {
  const t = useTranslations("profile.view");
  const ts = useTranslations("profile.settings");

  const accountItems = [
    {
      icon: "bx-palette",
      label: ts("theme"),
      value: preferences.theme
        ? preferences.theme.charAt(0).toUpperCase() + preferences.theme.slice(1)
        : "N/A",
    },
    {
      icon: "bx-world",
      label: ts("language"),
      value: preferences.lang ?? "N/A",
    },
    {
      icon: "bx-time",
      label: ts("timeZone"),
      value: preferences.timezone ?? "N/A",
    },
    {
      icon: "bx-shield-alt",
      label: t("gdprConsent"),
      value: gdpr?.dataProcessingConsent ? t("granted") : t("notGranted"),
    },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: t("accountSettings") }} />
        <PanelContent>
          <div className="info-list">
            {accountItems.map((item) => (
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

      <Panel>
        <PanelHeader header={{ title: t("notificationPreferences") }} />
        <PanelContent>
          {/* Vendors change their preferences here (there's no separate edit step) */}
          <NotificationPreferences />
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
};

SettingsTab.displayName = "SettingsTab";
