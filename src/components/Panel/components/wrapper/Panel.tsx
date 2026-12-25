"use client";

import { Icon } from "@components/Icon";
import { createPortal } from "react-dom";
import { Button } from "@components/FormElements";
import React, { ChangeEvent, ReactNode, useEffect, useState } from "react";

interface PanelProps {
  children?: ReactNode;
  className?: string;
  variant?: "default" | "alt-2";
  expandable?: boolean;
  headerTitleComponent?: ReactNode;
  header?: {
    title?: string | ReactNode;
  };
  searchOpts?: {
    value: string;
    placeholder?: string;
    onSearchChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  } | null;
  filterOpts?: {
    options: { label: string; labelKey?: string; value: string }[];
    onFilterChange: (value: string) => void;
  } | null;
}

export const Panel: React.FC<PanelProps> = ({
  children,
  className = "",
  variant = "default",
  expandable = false,
}) => {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.addEventListener("keydown", onEsc);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "";
    };
  }, [expanded]);

  const panelClass =
    `panel ${variant === "alt-2" ? "panel-alt-2" : ""} ${className}`.trim();

  const expandBtn = expandable ? (
    <Button
      variant="plain"
      className="panel-expand-btn"
      onClick={() => setExpanded((p) => !p)}
      title={expanded ? "Minimize" : "Expand"}
      type="button"
    >
      <Icon name={expanded ? "bx-exit-fullscreen" : "bx-fullscreen"} />
    </Button>
  ) : null;

  const content = (
    <div className={expanded ? "panel-expanded" : panelClass}>
      {expandBtn && (
        <div className="panel-expand-btn-container">{expandBtn}</div>
      )}
      {children}
    </div>
  );

  if (expanded && typeof window !== "undefined") {
    return createPortal(
      <div
        className="panel-overlay"
        onClick={(e) => {
          if (e.target === e.currentTarget) setExpanded(false);
        }}
      >
        {content}
      </div>,
      document.body
    );
  }

  return content;
};
