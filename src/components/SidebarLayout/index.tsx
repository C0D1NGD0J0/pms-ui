"use client";

import storage from "@utils/storage";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";
import React, { useEffect, useState } from "react";

// One remembered choice for every detail page, like the main nav's "sidebarCollapsed"
const COLLAPSED_STORAGE_KEY = "contentSidebarCollapsed";

interface SidebarLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  className?: string;
  // Width below which the sidebar stacks under the content (default: phones)
  stackBelow?: "sm" | "md";
}

export function SidebarLayout({
  children,
  sidebar,
  className,
  stackBelow = "sm",
}: SidebarLayoutProps) {
  const t = useTranslations("nav");
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    setIsCollapsed(
      storage.get<boolean>(COLLAPSED_STORAGE_KEY, "local") === true
    );
  }, []);

  const setCollapsed = (collapsed: boolean) => {
    setIsCollapsed(collapsed);
    storage.set(COLLAPSED_STORAGE_KEY, collapsed, "local");
  };

  const hasSidebar = sidebar != null;
  const rootClass = [
    "sidebar-layout",
    !hasSidebar && "sidebar-layout--no-sidebar",
    hasSidebar && isCollapsed && "sidebar-layout--collapsed",
    stackBelow === "md" && "sidebar-layout--stack-md",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass}>
      <div className="sidebar-layout__main">{children}</div>
      {hasSidebar && (
        <aside className="sidebar-layout__sidebar">
          {/* Collapsed: a slim card that reopens the panel, so it's never lost */}
          <Button
            variant="plain"
            type="button"
            className="sidebar-layout__rail"
            onClick={() => setCollapsed(false)}
            aria-label={t("sidebar.expand")}
            title={t("sidebar.expand")}
          >
            <span className="sidebar-layout__rail-icon">
              <i className="bx bx-chevron-left" />
            </span>
            <span className="sidebar-layout__rail-label">
              {t("sidebar.details")}
            </span>
          </Button>

          <Button
            variant="plain"
            type="button"
            className="sidebar-layout__toggle"
            onClick={() => setCollapsed(true)}
            aria-label={t("sidebar.collapse")}
            title={t("sidebar.collapse")}
          >
            <i className="bx bx-chevron-right" />
          </Button>

          <div className="sidebar-layout__content">
            <div className="sidebar-layout__content-inner">{sidebar}</div>
          </div>
        </aside>
      )}
    </div>
  );
}
