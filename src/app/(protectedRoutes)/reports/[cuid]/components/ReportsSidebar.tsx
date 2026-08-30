import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";

interface SidebarTab {
  key: string;
  label: string;
  icon: string;
  group: string;
  isVisible: boolean;
}

interface ReportsSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabs: SidebarTab[];
}

export function ReportsSidebar({
  activeTab,
  onTabChange,
  tabs,
}: ReportsSidebarProps) {
  const t = useTranslations("reports");
  const visibleTabs = tabs.filter((tab) => tab.isVisible);
  const groups = [...new Set(visibleTabs.map((tab) => tab.group))];

  return (
    <aside className="settings-sidebar">
      <div className="settings-sidebar__header">
        <h2>{t("pageTitle")}</h2>
        <p>{t("sidebarSubtitle")}</p>
      </div>

      {groups.map((group) => (
        <div key={group} className="nav-group">
          <div className="nav-group__title">{group}</div>
          {visibleTabs
            .filter((tab) => tab.group === group)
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
