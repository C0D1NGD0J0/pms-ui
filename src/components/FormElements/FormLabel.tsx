"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { Tooltip } from "@components/FormElements/Tooltip";

interface FormLabelProps {
  htmlFor: string;
  // Omit to render children instead (e.g. text with inline markup)
  label?: string;
  className?: string;
  children?: React.ReactNode;
  required?: boolean;
  style?: React.CSSProperties;
  hideLabel?: boolean; // For visually hiding but keeping accessible
  tooltip?: string;
}

/**
 * FormLabel component - Accessible label for form inputs
 */
export const FormLabel: React.FC<FormLabelProps> = ({
  htmlFor,
  className = "",
  children,
  label,
  style = {},
  required = false,
  hideLabel = false,
  tooltip,
}) => {
  const labelClasses = ["form-label", hideLabel ? "sr-only" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <label htmlFor={htmlFor} className={labelClasses} style={style}>
      {label ? label : children}
      {required && (
        <span className="text-danger" aria-hidden="true">
          {" "}
          *
        </span>
      )}
      {tooltip && (
        <Tooltip content={tooltip} placement="top">
          <span className="form-label__tooltip-icon">
            <Icon name="bx-info-circle" />
          </span>
        </Tooltip>
      )}
    </label>
  );
};
