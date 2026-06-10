"use client";

import React from "react";
import { ListItem } from "@components/ListItem/ListItem";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

export const PreferencesTab: React.FC = () => {
  const notificationItems = [
    { icon: "bx-envelope", label: "Email Notifications", value: "Enabled" },
    { icon: "bx-bell", label: "In-App Notifications", value: "Enabled" },
    { icon: "bx-wrench", label: "Maintenance Updates", value: "Enabled" },
    { icon: "bx-dollar", label: "Payment Alerts", value: "Enabled" },
  ];

  const regionalItems = [
    {
      icon: "bx-time",
      label: "Timezone",
      value: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    { icon: "bx-globe", label: "Language", value: "English" },
  ];

  return (
    <div className="vendor-overview">
      <PanelsWrapper>
        <Panel>
          <PanelHeader header={{ title: "Notifications" }} />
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

        <Panel>
          <PanelHeader header={{ title: "Regional Settings" }} />
          <PanelContent>
            <div className="info-list">
              {regionalItems.map((item, i) => (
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
    </div>
  );
};

PreferencesTab.displayName = "PreferencesTab";
