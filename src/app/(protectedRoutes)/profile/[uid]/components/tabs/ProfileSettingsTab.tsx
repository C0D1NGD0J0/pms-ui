"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { userService } from "@services/users";
import { Button } from "@components/FormElements";
import { useNotification } from "@hooks/useNotification";
import { ListItem } from "@components/ListItem/ListItem";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  tourStorageKey,
  TOUR_REGISTRY,
  getTourConfig,
  tourStorage,
  TourId,
} from "@src/tours";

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

      <ResetToursPanel />
    </PanelsWrapper>
  );
};

function ResetToursPanel() {
  const { user } = useAuth();
  const t = useTranslations("profile.security");
  const tt = useTranslations("tours");
  const { openNotification } = useNotification();
  const [isResetting, setIsResetting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const cuid = user?.client?.cuid;

  const handleReset = async () => {
    setIsResetting(true);
    try {
      for (const tour of TOUR_REGISTRY) {
        tourStorage.remove(tourStorageKey(tour.id, tour.version));
      }
      if (cuid) {
        await userService.resetTours(cuid);
      }
      openNotification("success", t("toursReset"), t("toursResetMessage"));
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message ||
        (error as Error)?.message ||
        t("toursResetFailed");
      openNotification("error", t("toursResetFailed"), msg);
    } finally {
      setIsResetting(false);
    }
  };

  const handleStartTour = async () => {
    setIsStarting(true);
    try {
      // Switch to Overview tab first so tour starts from the header
      const overviewTab = document.querySelector(
        '[data-tab="overview"]'
      ) as HTMLElement | null;
      overviewTab?.click();

      // Small delay for tab content to render
      await new Promise((resolve) => setTimeout(resolve, 400));

      const config = getTourConfig(TourId.PROFILE);
      if (!config) return;

      const [{ driver }, { steps }] = await Promise.all([
        import("driver.js"),
        config.loader(),
      ]);

      const driverInstance = driver({
        showProgress: true,
        animate: true,
        allowClose: true,
        overlayColor: "rgba(0, 0, 0, 0.5)",
        stagePadding: 8,
        stageRadius: 8,
        popoverClass: "pms-tour-popover",
        steps: steps.map((s, i) => {
          const key = `profile.${i}`;
          const hasKey = tt.has(`${key}.title`);
          return {
            element: s.element,
            popover: {
              title: hasKey ? tt(`${key}.title`) : s.popover.title,
              description: hasKey
                ? tt(`${key}.description`)
                : s.popover.description,
              side: s.popover.side,
              align: s.popover.align,
            },
            onHighlightStarted: s.onHighlightStarted,
          };
        }),
        onDestroyStarted: () => {
          driverInstance.destroy();
        },
      });

      driverInstance.drive();
    } catch {
      openNotification("error", t("guidedTours"), t("tourStartFailed"));
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <Panel>
      <PanelHeader header={{ title: t("guidedTours") }} />
      <PanelContent>
        <div className="info-list">
          <p>{t("guidedToursDescription")}</p>
          <div className="btn-group">
            <Button
              type="button"
              label={t("startProfileTour")}
              className="btn btn-primary btn-sm"
              icon={<Icon name="bx-play" />}
              onClick={handleStartTour}
              loading={isStarting}
              disabled={isStarting || isResetting}
            />
            <Button
              type="button"
              label={t("resetAllTours")}
              className="btn btn-outline btn-sm"
              icon={<Icon name="bx-revision" />}
              onClick={handleReset}
              loading={isResetting}
              disabled={isResetting || isStarting}
            />
          </div>
        </div>
      </PanelContent>
    </Panel>
  );
}
