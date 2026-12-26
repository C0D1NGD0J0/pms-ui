import React, { CSSProperties } from "react";
import { ButtonSpinner } from "@components/ButtonSpinner";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  // Optional only when the button renders children (plain or renderChildren)
  label?: string;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
  style?: CSSProperties;
  icon?: React.ReactNode;
  // Sets the native `form` attribute, and wins over a `form` passed directly
  formId?: string;
  // Render children in place of the label, icon and loading spinner (plain does by default)
  renderChildren?: boolean;
  iconPosition?: "left" | "right";
  type?: "button" | "submit" | "reset";
  loading?: boolean;
  loadingText?: string;
  // "plain" skips the .btn styles: for custom controls (chips, tiles, icon
  // toggles, nav arrows) that bring their own SCSS. Plain renders children.
  variant?: "default" | "plain";
  ref?: React.Ref<HTMLButtonElement>;
}

export const Button: React.FC<ButtonProps> = ({
  icon,
  label = "",
  className,
  formId = "",
  ariaLabel,
  "aria-label": ariaLabelAttribute,
  type = "button",
  variant = "default",
  renderChildren,
  iconPosition = "left",
  loading = false,
  loadingText = "Processing...",
  disabled = false,
  children,
  ...buttonProps
}) => {
  const isPlain = variant === "plain";
  const shouldRenderChildren = renderChildren ?? isPlain;
  const isDisabled = disabled || loading;
  const displayText = loading ? loadingText : label;
  const classNames = [
    isPlain ? "" : "btn",
    className,
    loading && !isPlain ? "btn-loading" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...buttonProps}
      type={type}
      {...(formId && formId.trim() !== "" && { form: formId })}
      disabled={isDisabled}
      aria-label={ariaLabel || ariaLabelAttribute || displayText || undefined}
      className={classNames || undefined}
    >
      {shouldRenderChildren ? (
        children
      ) : (
        <>
          {loading && iconPosition === "left" && (
            <span className="btn-icon btn-spinner-icon">
              <ButtonSpinner size="sm" />
            </span>
          )}
          {!loading && icon && iconPosition === "left" && (
            <span className="btn-icon">{icon}</span>
          )}
          <span className={loading ? "btn-text-loading" : ""}>
            {displayText}
          </span>
          {loading && iconPosition === "right" && (
            <span className="btn-icon btn-spinner-icon">
              <ButtonSpinner size="sm" />
            </span>
          )}
          {!loading && icon && iconPosition === "right" && (
            <span className="btn-icon">{icon}</span>
          )}
        </>
      )}
    </button>
  );
};
