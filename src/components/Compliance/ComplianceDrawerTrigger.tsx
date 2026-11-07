import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";

interface ComplianceDrawerTriggerProps {
  onClick: () => void;
  /** When true the button pulses to draw attention (e.g. rent exceeds guideline). */
  attention?: boolean;
  /** Button base classes — match the sibling Back button's shape. */
  buttonClassName?: string;
  className?: string;
}

export const ComplianceDrawerTrigger: React.FC<
  ComplianceDrawerTriggerProps
> = ({
  onClick,
  attention = false,
  buttonClassName = "btn-outline",
  className = "",
}) => {
  const t = useTranslations("compliance");

  return (
    <button
      type="button"
      onClick={onClick}
      className={`btn ${buttonClassName} compliance-trigger ${
        attention ? "compliance-trigger--attention" : ""
      } ${className}`}
      aria-label={t("open")}
    >
      <Icon name="bx-shield-quarter" />
      <span>{t("triggerLabel")}</span>
    </button>
  );
};
