"use client";

import React from "react";
import { ListItem } from "@components/ListItem/ListItem";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface ProfileSettingsTabProps {
  settings?: {
    theme?: string;
    lang?: string;
    timeZone?: string;
    loginType?: string;
    gdprSettings?: {
      dataProcessingConsent?: boolean;
    };
    notifications?: {
      emailNotifications?: boolean;
      inAppNotifications?: boolean;
      maintenance?: boolean;
      payments?: boolean;
      system?: boolean;
      announcements?: boolean;
    };
  };
  policies?: {
    tos?: { accepted?: boolean };
    marketing?: { accepted?: boolean };
  };
}

export const ProfileSettingsTab: React.FC<ProfileSettingsTabProps> = ({
  policies,
  settings,
}) => {
  const settingsItems = [
    {
      icon: "bx-palette",
      label: "Theme",
      value: settings?.theme
        ? settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)
        : "N/A",
    },
    { icon: "bx-world", label: "Language", value: settings?.lang ?? "N/A" },
    {
      icon: "bx-time",
      label: "Time Zone",
      value: settings?.timeZone ?? "N/A",
    },
    {
      icon: "bx-key",
      label: "Login Type",
      value: settings?.loginType ?? "N/A",
    },
    {
      icon: "bx-shield-alt",
      label: "GDPR Consent",
      value: settings?.gdprSettings?.dataProcessingConsent
        ? "Granted"
        : "Not Granted",
    },
    {
      icon: "bx-file",
      label: "Terms of Service",
      value: policies?.tos?.accepted ? "Accepted" : "Not Accepted",
    },
    {
      icon: "bx-envelope",
      label: "Marketing Emails",
      value: policies?.marketing?.accepted ? "Opted In" : "Opted Out",
    },
  ];

  const notificationItems = [
    {
      icon: "bx-envelope",
      label: "Email Notifications",
      value: settings?.notifications?.emailNotifications
        ? "Enabled"
        : "Disabled",
    },
    {
      icon: "bx-mobile",
      label: "In-App Notifications",
      value: settings?.notifications?.inAppNotifications
        ? "Enabled"
        : "Disabled",
    },
    {
      icon: "bx-wrench",
      label: "Maintenance Alerts",
      value: settings?.notifications?.maintenance ? "Enabled" : "Disabled",
    },
    {
      icon: "bx-credit-card",
      label: "Payment Alerts",
      value: settings?.notifications?.payments ? "Enabled" : "Disabled",
    },
    {
      icon: "bx-cog",
      label: "System Notifications",
      value: settings?.notifications?.system ? "Enabled" : "Disabled",
    },
    {
      icon: "bx-megaphone",
      label: "Announcements",
      value: settings?.notifications?.announcements ? "Enabled" : "Disabled",
    },
    {
      icon: "bx-message-square-dots",
      label: "SMS Notifications",
      value: (settings as Record<string, unknown>)?.smsConsent &&
        (settings as Record<string, unknown> & { smsConsent: { consented: boolean } }).smsConsent?.consented
        ? "Opted In"
        : "Not Opted In",
    },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: "Account Settings" }} />
        <PanelContent>
          <div className="info-list">
            {settingsItems.map((item, i) => (
              <ListItem
                key={i}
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
        <PanelHeader header={{ title: "Notification Preferences" }} />
        <PanelContent>
          <div className="info-list">
            {notificationItems.map((item, i) => (
              <ListItem
                key={i}
                variant="info"
                icon={item.icon}
                title={item.label}
                subtitle={item.value}
              />
            ))}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
};
