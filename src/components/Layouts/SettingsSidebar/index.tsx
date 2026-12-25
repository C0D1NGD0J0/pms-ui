"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

export interface SettingsSidebarTab {
  key: string;
  label: string;
  icon: string;
  group: string;
  groupVariant?: "primary" | "success" | "danger" | "warning";
  isVisible: boolean;
  hasAlert?: boolean;
  alertVariant?: "danger" | "warning";
}

interface SettingsSidebarProps {
  title: string;
  subtitle: string;
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabs: SettingsSidebarTab[];
}

export function SettingsSidebar({
  title,
  subtitle,
  activeTab,
  onTabChange,
  tabs,
}: SettingsSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const visibleTabs = tabs.filter((t) => t.isVisible);
  const groups = [...new Set(visibleTabs.map((t) => t.group))];

  const getGroupVariant = (group: string) =>
    visibleTabs.find((t) => t.group === group)?.groupVariant;

  return (
    <aside
      className={`settings-sidebar${collapsed ? " settings-sidebar--collapsed" : ""}`}
    >
      <div className="settings-sidebar__header">
        <div className="settings-sidebar__header-row">
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          <Button
            variant="plain"
            type="button"
            className="settings-sidebar__toggle"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Icon name={collapsed ? "bx-chevron-right" : "bx-chevron-left"} />
          </Button>
        </div>
      </div>

      {groups.map((group) => {
        const variant = getGroupVariant(group);
        return (
          <div
            key={group}
            className={`nav-group${variant ? ` nav-group--${variant}` : ""}`}
          >
            <div className="nav-group__title">{group}</div>
            {visibleTabs
              .filter((t) => t.group === group)
              .map((tab) => (
                <Button
                  variant="plain"
                  key={tab.key}
                  type="button"
                  className={`nav-item${activeTab === tab.key ? " nav-item--active" : ""}`}
                  onClick={() => onTabChange(tab.key)}
                  title={collapsed ? tab.label : undefined}
                >
                  <Icon name={tab.icon} />
                  <span className="nav-item__label">{tab.label}</span>
                  {tab.hasAlert && (
                    <span
                      className={`dot dot--${tab.alertVariant || "danger"}`}
                    />
                  )}
                </Button>
              ))}
          </div>
        );
      })}
    </aside>
  );
}
