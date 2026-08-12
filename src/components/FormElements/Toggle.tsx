import { Icon } from "@components/Icon";
import React, { KeyboardEvent } from "react";

type ToggleProps = {
  id?: string;
  className?: string;
  onChange: (newState: boolean, name?: string) => void;
  initialState?: boolean;
  name?: string;
  disabled?: boolean;
};

export const Toggle: React.FC<ToggleProps> = ({
  className = "",
  onChange,
  initialState = false,
  id,
  name,
  disabled = false,
}) => {
  const toggle = () => {
    if (disabled) return;
    onChange(!initialState, name);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "Enter" || e.key === " ") {
      toggle();
    }
  };

  return (
    <div className="toggle-wrapper">
      <div
        id={id}
        className={`toggle ${initialState ? "toggled" : ""} ${
          disabled ? "disabled" : ""
        } ${className}`}
        onClick={toggle}
        onKeyDown={handleKeyDown}
        tabIndex={disabled ? -1 : 0}
        role="switch"
        aria-checked={initialState}
        aria-disabled={disabled}
        data-name={name}
      >
        <div className="toggle-handle"></div>
      </div>
      <Icon
        name="bx-lock-alt"
        className="toggle-lock-icon"
        aria-hidden="true"
      />
    </div>
  );
};
