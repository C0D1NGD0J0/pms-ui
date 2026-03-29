import React from "react";

interface SidebarLayoutProps {
  children: React.ReactNode;
  sidebar: React.ReactNode;
  className?: string;
}

export function SidebarLayout({ children, sidebar, className }: SidebarLayoutProps) {
  return (
    <div className={`sidebar-layout${className ? ` ${className}` : ""}`}>
      <div className="sidebar-layout__main">{children}</div>
      <aside className="sidebar-layout__sidebar">{sidebar}</aside>
    </div>
  );
}
