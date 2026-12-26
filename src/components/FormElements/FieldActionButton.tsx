import React from "react";
import { Button } from "@components/FormElements/Button";

interface FieldActionButtonProps {
  onClick: () => void;
  disabled?: boolean;
  icon?: string;
  label: string;
  type?: "button" | "submit" | "reset";
}

export const FieldActionButton: React.FC<FieldActionButtonProps> = ({
  onClick,
  disabled = false,
  icon,
  label,
  type = "button",
}) => {
  return (
    <Button
      variant="plain"
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="auth-icon-input__action-button"
    >
      {icon && <i className={`bx ${icon}`}></i>}
      {label}
    </Button>
  );
};
