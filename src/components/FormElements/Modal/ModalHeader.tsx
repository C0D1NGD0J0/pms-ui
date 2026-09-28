"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";

import { Button } from "../Button";
import { ModalHeaderProps } from "./interface";

export function ModalHeader({
  title,
  onClose,
  className = "",
}: ModalHeaderProps) {
  const tc = useTranslations("common.actions");

  return (
    <div className={`modal-header ${className}`}>
      {title && <h2 className="modal-title">{title}</h2>}
      {onClose && (
        <Button
          label=""
          type="button"
          onClick={onClose}
          ariaLabel={tc("close")}
          className="modal-close"
          icon={<Icon name="bx-x" />}
        />
      )}
    </div>
  );
}
