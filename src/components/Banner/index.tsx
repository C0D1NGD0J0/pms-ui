"use client";
import { Icon } from "@components/Icon";
import React, { useEffect, useRef } from "react";
import { Button } from "@components/FormElements";

interface BannerAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "outline";
  loading?: boolean;
  disabled?: boolean;
}

interface BannerProps {
  type?: "warning" | "success" | "error" | "info";
  title: string;
  description?: string | React.ReactNode;
  icon?: string; // boxicon class name (e.g., "bx-time-five")
  actions?: BannerAction[];
  dismissible?: boolean;
  autoDismissible?: boolean;
  autoDismissDelay?: number; // in milliseconds, default 5000
  onDismiss?: () => void;
  className?: string;
}

export const Banner: React.FC<BannerProps> = ({
  type = "info",
  title,
  description,
  icon,
  actions = [],
  dismissible = false,
  autoDismissible = false,
  autoDismissDelay = 5000,
  onDismiss,
  className = "",
}) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (autoDismissible && onDismiss) {
      timeoutRef.current = setTimeout(() => {
        onDismiss();
      }, autoDismissDelay);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [autoDismissible, autoDismissDelay, onDismiss]);

  const handleManualDismiss = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (onDismiss) {
      onDismiss();
    }
  };
  return (
    <div
      className={`banner banner-${type} ${className}`}
      role="banner"
      aria-live="polite"
    >
      <div className="banner-content">
        {icon && (
          <div className="banner-content__icon">
            <i className={`bx ${icon}`}></i>
          </div>
        )}

        <div className="banner-content__info">
          <div className="title">
            <strong>{title}</strong>
          </div>
          {description && <div className="description">{description}</div>}
        </div>

        <div className="banner-content__actions">
          {actions.map((action, index) => (
            <Button
              key={index}
              label={action.label}
              onClick={action.onClick}
              className={`btn-${action.variant || "secondary"}`}
              loading={action.loading}
              disabled={action.disabled || action.loading}
            />
          ))}

          {dismissible && (
            <Button
              variant="plain"
              type="button"
              className="dismiss-btn"
              onClick={handleManualDismiss}
              aria-label="Dismiss banner"
            >
              <Icon name="bx-x" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Banner;
