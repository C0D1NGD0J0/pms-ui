"use client";

import React from "react";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("profile.view");
  const ts = useTranslations("profile.settings");
  const tn = useTranslations("profile.notifications");

  const settingsItems = [
    {
      icon: "bx-palette",
      label: ts("theme"),
      value: settings?.theme
        ? settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)
        : "N/A",
    },
    { icon: "bx-world", label: ts("language"), value: settings?.lang ?? "N/A" },
    {
      icon: "bx-time",
      label: ts("timeZone"),
      value: settings?.timeZone ?? "N/A",
    },
    {
      icon: "bx-key",
      label: ts("loginType"),
      value: settings?.loginType ?? "N/A",
    },
    {
      icon: "bx-shield-alt",
      label: t("gdprConsent"),
      value: settings?.gdprSettings?.dataProcessingConsent
        ? t("granted")
        : t("notGranted"),
    },
    {
      icon: "bx-file",
      label: "Terms of Service",
      value: policies?.tos?.accepted ? t("accepted") : t("notAccepted"),
    },
    {
      icon: "bx-envelope",
      label: t("marketingEmails"),
      value: policies?.marketing?.accepted ? t("optedIn") : t("optedOut"),
    },
  ];

  const notificationItems = [
    {
      icon: "bx-envelope",
      label: t("emailNotifications"),
      value: settings?.notifications?.emailNotifications
        ? t("enabled")
        : t("disabled"),
    },
    {
      icon: "bx-mobile",
      label: t("inAppNotifications"),
      value: settings?.notifications?.inAppNotifications
        ? t("enabled")
        : t("disabled"),
    },
    {
      icon: "bx-wrench",
      label: t("maintenanceAlerts"),
      value: settings?.notifications?.maintenance
        ? t("enabled")
        : t("disabled"),
    },
    {
      icon: "bx-credit-card",
      label: t("paymentAlerts"),
      value: settings?.notifications?.payments ? t("enabled") : t("disabled"),
    },
    {
      icon: "bx-cog",
      label: t("systemNotifications"),
      value: settings?.notifications?.system ? t("enabled") : t("disabled"),
    },
    {
      icon: "bx-megaphone",
      label: tn("announcements"),
      value: settings?.notifications?.announcements
        ? t("enabled")
        : t("disabled"),
    },
    {
      icon: "bx-message-square-dots",
      label: tn("sms"),
      value:
        (settings as Record<string, unknown>)?.smsConsent &&
        (
          settings as Record<string, unknown> & {
            smsConsent: { consented: boolean };
          }
        ).smsConsent?.consented
          ? t("optedIn")
          : t("notOptedIn"),
    },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: t("accountSettings") }} />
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
        <PanelHeader header={{ title: t("notificationPreferences") }} />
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
