"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";

interface CreateMethodSelectorProps {
  onSelectCsv: () => void;
  onSelectManual: () => void;
  csvDisabled?: boolean;
}

export function CreateMethodSelector({
  onSelectCsv,
  onSelectManual,
  csvDisabled = false,
}: CreateMethodSelectorProps) {
  const t = useTranslations("properties.createMethod");

  return (
    <div className="create-method-selector">
      <h4 className="create-method-selector__title">{t("title")}</h4>
      <p className="create-method-selector__subtitle">{t("subtitle")}</p>

      <div
        role="button"
        data-role="manager"
        tabIndex={csvDisabled ? -1 : 0}
        className={`role-tile create-method-selector__csv ${
          csvDisabled ? "disabled" : ""
        }`}
        onClick={csvDisabled ? undefined : onSelectCsv}
        onKeyDown={(e) => !csvDisabled && e.key === "Enter" && onSelectCsv()}
      >
        <span className="create-method-selector__badge">
          {t("recommended")}
        </span>
        <div className="role-tile-icon">
          <Icon name="bx-upload" size="2rem" />
        </div>
        <span className="role-tile-title">{t("csvTitle")}</span>
        <span className="role-tile-subtitle">{t("csvDescription")}</span>
      </div>

      <div className="create-method-selector__alt">
        <span className="create-method-selector__alt-text">
          {t("manualPrompt")}
        </span>
        <button
          type="button"
          className="create-method-selector__alt-link"
          onClick={onSelectManual}
        >
          <Icon name="bx-plus-circle" />
          {t("manualAction")}
        </button>
      </div>
    </div>
  );
}
