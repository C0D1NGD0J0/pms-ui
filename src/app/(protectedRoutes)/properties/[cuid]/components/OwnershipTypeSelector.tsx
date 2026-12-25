"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";

export type OwnershipType = "company_owned" | "external_owner" | "self_owned";

interface OwnershipTypeSelectorProps {
  selected: OwnershipType | null;
  onSelect: (type: OwnershipType | null) => void;
}

const OWNERSHIP_OPTIONS: {
  value: OwnershipType;
  icon: string;
  labelKey: string;
  descKey: string;
  verificationKey: string;
  accent: "brand" | "warning" | "success";
}[] = [
  {
    value: "company_owned",
    icon: "bx-building",
    labelKey: "companyOwned",
    descKey: "companyOwnedDesc",
    verificationKey: "companyOwnedVerification", // optional deed upload
    accent: "brand",
  },
  {
    value: "external_owner",
    icon: "bx-user",
    labelKey: "externalOwner",
    descKey: "externalOwnerDesc",
    verificationKey: "externalOwnerVerification",
    accent: "warning",
  },
  {
    value: "self_owned",
    icon: "bx-home",
    labelKey: "selfOwned",
    descKey: "selfOwnedDesc",
    verificationKey: "selfOwnedVerification",
    accent: "success",
  },
];

export function OwnershipTypeSelector({
  selected,
  onSelect,
}: OwnershipTypeSelectorProps) {
  const t = useTranslations("properties.ownership");

  if (selected) {
    const option = OWNERSHIP_OPTIONS.find((o) => o.value === selected);
    return (
      <div className="ownership-summary">
        <Icon name={option?.icon || "bx-building"} />
        <span className="ownership-summary__label">
          {t(`types.${option?.labelKey || "companyOwned"}`)}
        </span>
        <Button
          variant="plain"
          type="button"
          className="ownership-summary__change"
          onClick={() => onSelect(null)}
        >
          {t("change")}
        </Button>
      </div>
    );
  }

  return (
    <div className="ownership-selector">
      <h4 className="ownership-selector__title">{t("selectTitle")}</h4>
      <p className="ownership-selector__subtitle">{t("selectSubtitle")}</p>
      <div className="ownership-selector__grid">
        {OWNERSHIP_OPTIONS.map((option) => (
          <div
            key={option.value}
            className="role-tile"
            data-accent={option.accent}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(option.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(option.value);
              }
            }}
          >
            <div className="role-tile-icon">
              <Icon name={option.icon} size="2rem" />
            </div>
            <span className="role-tile-title">
              {t(`types.${option.labelKey}`)}
            </span>
            <span className="role-tile-description">
              {t(`types.${option.descKey}`)}
            </span>
            <span className="ownership-selector__verification">
              {t(`types.${option.verificationKey}`)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
