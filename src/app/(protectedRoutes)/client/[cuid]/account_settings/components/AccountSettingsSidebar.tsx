import React, { useState } from "react";
import { Icon } from "@components/Icon";

interface SidebarTab {
  key: string;
  label: string;
  icon: string;
  group: string;
  isVisible: boolean;
  hasAlert?: boolean;
  alertVariant?: "danger" | "warning";
}

interface AccountSettingsSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabs: SidebarTab[];
}

export function AccountSettingsSidebar({
  activeTab,
  onTabChange,
  tabs,
}: AccountSettingsSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const visibleTabs = tabs.filter((t) => t.isVisible);
  const groups = [...new Set(visibleTabs.map((t) => t.group))];

  return (
    <aside
      className={`settings-sidebar${collapsed ? " settings-sidebar--collapsed" : ""}`}
    >
      <div className="settings-sidebar__header">
        <div className="settings-sidebar__header-row">
          <div>
            <h2>Settings</h2>
            <p>Account & Billing</p>
          </div>
          <button
            type="button"
            className="settings-sidebar__toggle"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Icon name={collapsed ? "bx-chevron-right" : "bx-chevron-left"} />
          </button>
        </div>
      </div>

      {groups.map((group) => (
        <div key={group} className="nav-group">
          <div className="nav-group__title">{group}</div>
          {visibleTabs
            .filter((t) => t.group === group)
            .map((tab) => (
              <button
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
              </button>
            ))}
        </div>
      ))}
    </aside>
  );
}
