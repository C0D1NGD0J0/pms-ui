import React from "react";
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
  const visibleTabs = tabs.filter((t) => t.isVisible);
  const groups = [...new Set(visibleTabs.map((t) => t.group))];

  return (
    <aside className="settings-sidebar">
      <div className="settings-sidebar__header">
        <h2>Settings</h2>
        <p>Account & Billing</p>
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
              >
                <Icon name={tab.icon} />
                {tab.label}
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
