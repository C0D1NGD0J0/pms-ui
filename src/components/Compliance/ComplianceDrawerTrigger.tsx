import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";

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
    <Button
      type="button"
      onClick={onClick}
      className={`${buttonClassName} compliance-trigger ${
        attention ? "compliance-trigger--attention" : ""
      } ${className}`}
      aria-label={t("open")}
      icon={<Icon name="bx-shield-quarter" />}
      label={t("triggerLabel")}
    />
  );
};
