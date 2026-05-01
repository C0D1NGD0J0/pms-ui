import React from "react";

interface SidebarLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  className?: string;
}

export function SidebarLayout({
  children,
  sidebar,
  className,
}: SidebarLayoutProps) {
  const hasSidebar = sidebar != null;
  const rootClass = [
    "sidebar-layout",
    !hasSidebar && "sidebar-layout--no-sidebar",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass}>
      <div className="sidebar-layout__main">{children}</div>
      {hasSidebar && (
        <aside className="sidebar-layout__sidebar">{sidebar}</aside>
      )}
    </div>
  );
}
