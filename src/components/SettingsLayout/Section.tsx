import React from "react";
import { Icon } from "@components/Icon";

interface SectionProps {
  title: string;
  icon?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function Section({
  title,
  icon,
  subtitle,
  action,
  children,
}: SectionProps) {
  return (
    <div className="section">
      <div className="section__header">
        <div>
          <h3 className="section__title">
            {icon && <Icon name={icon} />} {title}
          </h3>
          {subtitle && <p className="section__subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
