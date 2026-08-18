import React from "react";
import { Icon } from "@components/Icon";

interface SettingsCardProps {
  icon?: string;
  iconVariant?: "primary" | "success" | "warning" | "danger";
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  highlight?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function SettingsCard({
  icon,
  iconVariant = "primary",
  title,
  subtitle,
  badge,
  highlight,
  footer,
  children,
}: SettingsCardProps) {
  const rootClass = ["settings-card", highlight && "settings-card--highlight"]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass}>
      <div className="settings-card__header">
        {icon && (
          <div
            className={`settings-card__icon settings-card__icon--${iconVariant}`}
          >
            <Icon name={icon} />
          </div>
        )}
        <div>
          <h3 className="settings-card__title">{title}</h3>
          {subtitle && <p className="settings-card__subtitle">{subtitle}</p>}
        </div>
        {badge}
      </div>
      <div className="settings-card__body">{children}</div>
      {footer && <div className="settings-card__footer">{footer}</div>}
    </div>
  );
}
