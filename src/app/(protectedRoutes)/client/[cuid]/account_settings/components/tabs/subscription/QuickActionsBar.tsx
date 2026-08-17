import React from "react";
import { Icon } from "@components/Icon";

interface QuickAction {
  label: string;
  icon: string;
  onClick: () => void;
}

interface QuickActionsBarProps {
  actions: QuickAction[];
}

export function QuickActionsBar({ actions }: QuickActionsBarProps) {
  if (!actions.length) return null;

  return (
    <div className="quick-actions">
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          className="quick-action"
          onClick={action.onClick}
        >
          <Icon name={action.icon} />
          {action.label}
        </button>
      ))}
    </div>
  );
}
