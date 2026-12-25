import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

interface TableActionButtonProps {
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  // Boxicon name, e.g. "bx-edit"
  icon: string;
  // Shown as the tooltip and read out as the button's name
  title: string;
}

/** Icon-only action in a table row (edit, delete, remind…). */
export const TableActionButton = ({
  onClick,
  disabled = false,
  icon,
  title,
}: TableActionButtonProps) => (
  <Button
    variant="plain"
    type="button"
    className="table-action-btn"
    title={title}
    aria-label={title}
    onClick={onClick}
    disabled={disabled}
  >
    <Icon name={icon} />
  </Button>
);
