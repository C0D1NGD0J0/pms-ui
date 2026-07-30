"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";

export interface CollapsibleSectionProps {
  title: string;
  icon: string;
  badge?: string;
  variant?: "default" | "ai" | "notes" | "internal" | "dispute";
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  icon,
  badge,
  variant = "default",
  defaultOpen = false,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const classes = [
    "collapsible-section",
    isOpen ? "collapsible-section--open" : "",
    variant !== "default" ? `collapsible-section--${variant}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <button
        type="button"
        aria-expanded={isOpen}
        className="collapsible-section__header"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name={icon} />
        <span className="collapsible-section__title">{title}</span>
        {badge && <span className="collapsible-section__badge">{badge}</span>}
        <Icon name="bx-chevron-down" className="collapsible-section__chevron" />
      </button>
      {isOpen && <div className="collapsible-section__content">{children}</div>}
    </div>
  );
};
