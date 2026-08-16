import React from "react";
import { Icon } from "@components/Icon";

interface SidebarTab {
  key: string;
  label: string;
  icon: string;
  group: string;
  isVisible: boolean;
}

interface PaymentsSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabs: SidebarTab[];
}

export function PaymentsSidebar({
  activeTab,
  onTabChange,
  tabs,
}: PaymentsSidebarProps) {
  const visibleTabs = tabs.filter((t) => t.isVisible);
  const groups = [...new Set(visibleTabs.map((t) => t.group))];

  return (
    <aside className="settings-sidebar">
      <div className="settings-sidebar__header">
        <h2>Payments</h2>
        <p>Manage & Track</p>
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
              </button>
            ))}
        </div>
      ))}
    </aside>
  );
}
