"use client";

import React from "react";
import { ListItem } from "@components/ListItem/ListItem";
import { ToggleListItem } from "@components/FormElements";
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
  gdpr?: Record<string, any>;
  isPhoneVerified?: boolean;
  smsConsented?: boolean;
  onSMSConsentChange?: (consented: boolean) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  preferences,
  gdpr,
  isPhoneVerified,
  smsConsented,
  onSMSConsentChange,
}) => {
  const accountItems = [
    {
      icon: "bx-palette",
      label: "Theme",
      value: preferences.theme
        ? preferences.theme.charAt(0).toUpperCase() + preferences.theme.slice(1)
        : "N/A",
    },
    {
      icon: "bx-world",
      label: "Language",
      value: preferences.lang ?? "N/A",
    },
    {
      icon: "bx-time",
      label: "Time Zone",
      value: preferences.timezone ?? "N/A",
    },
    {
      icon: "bx-shield-alt",
      label: "GDPR Consent",
      value: gdpr?.dataProcessingConsent ? "Granted" : "Not Granted",
    },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: "Account Settings" }} />
        <PanelContent>
          <div className="info-list">
            {accountItems.map((item, i) => (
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
          <ToggleListItem
            title="SMS Notifications"
            description={
              isPhoneVerified
                ? "Receive important notifications via SMS"
                : "Verify your phone number to enable SMS notifications"
            }
            icon="bx-message-square-dots"
            initialState={smsConsented || false}
            onChange={(newState) => onSMSConsentChange?.(newState)}
            name="smsConsent"
            disabled={!isPhoneVerified}
          />
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
};

SettingsTab.displayName = "SettingsTab";
