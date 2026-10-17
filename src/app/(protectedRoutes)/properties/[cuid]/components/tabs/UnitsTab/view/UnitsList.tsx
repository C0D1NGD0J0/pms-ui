import React from "react";
import { Icon } from "@components/Icon";
import { Badge } from "@components/Badge";
import { useTranslations } from "next-intl";
import { Button, Select } from "@components/FormElements";
import { UnitFormValues } from "@interfaces/unit.interface";

import { UNIT_STATUS_BADGE, getUnitStatus, isDraftUnit } from "./unitStatus";

interface Option {
  value: string;
  label: string;
}

interface Props {
  units: UnitFormValues[];
  currentUnit: UnitFormValues | null;
  onSelect: (unit: UnitFormValues) => void;
  validateUnit: (unit: UnitFormValues) => { isValid: boolean };
  hasUnsavedChanges: (unit: UnitFormValues) => boolean;
  canAddUnit: boolean;
  onAddUnit: () => void;
  onImportCsv: () => void;
  hasNextPage?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  numberingScheme: string;
  onNumberingSchemeChange: (scheme: string) => void;
  numberingOptions: Option[];
  unitTypeOptions: Option[];
}

export function UnitsList({
  units,
  currentUnit,
  onSelect,
  validateUnit,
  hasUnsavedChanges,
  canAddUnit,
  onAddUnit,
  onImportCsv,
  hasNextPage,
  isLoadingMore,
  onLoadMore,
  numberingScheme,
  onNumberingSchemeChange,
  numberingOptions,
  unitTypeOptions,
}: Props) {
  const t = useTranslations("properties.units");

  const unitTypeLabel = (value?: string) =>
    unitTypeOptions.find((option) => option.value === value)?.label || value;

  const unitSummary = (unit: UnitFormValues) =>
    [
      unitTypeLabel(unit.unitType),
      unit.specifications?.bedrooms != null &&
        t("bedsShort", { count: unit.specifications.bedrooms }),
      unit.specifications?.bathrooms != null &&
        t("bathsShort", { count: unit.specifications.bathrooms }),
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <aside className="units-list" aria-label={t("listTitle")}>
      <div className="units-list__header">
        <h4 className="units-list__title">
          {t("listTitle")}
          <span className="units-list__count">{units.length}</span>
        </h4>
        <div className="units-list__actions">
          <Button
            type="button"
            label={t("importCsv")}
            className="btn btn-default btn-sm"
            icon={<Icon name="bx-upload" />}
            disabled={!canAddUnit}
            onClick={onImportCsv}
          />
          <Button
            type="button"
            label={t("addUnit")}
            className="btn btn-primary btn-sm"
            icon={<Icon name="bx-plus" />}
            disabled={!canAddUnit}
            onClick={onAddUnit}
          />
        </div>
      </div>

      {numberingOptions.length > 0 && (
        <div className="units-list__scheme">
          <label htmlFor="unitNumberingScheme">{t("numbering")}</label>
          <Select
            id="unitNumberingScheme"
            name="unitNumberingScheme"
            value={numberingScheme}
            options={numberingOptions}
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              onNumberingSchemeChange(
                typeof value === "string" ? value : value.target.value
              )
            }
          />
        </div>
      )}

      <ul className="units-list__items">
        {units.map((unit, index) => {
          const isActive = !!currentUnit && currentUnit.puid === unit.puid;
          const status = getUnitStatus({
            isValid: validateUnit(unit).isValid,
            isDraft: isDraftUnit(unit),
            hasChanges: hasUnsavedChanges(unit),
          });
          const badge = UNIT_STATUS_BADGE[status];
          const summary = unitSummary(unit);

          return (
            <li key={unit.puid || index}>
              <button
                type="button"
                className={`units-list__item units-list__item--${status}${
                  isActive ? " units-list__item--active" : ""
                }`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => onSelect(unit)}
              >
                <span className="units-list__item-row">
                  <span className="units-list__item-number">
                    {unit.unitNumber || t("unitFallback", { index: index + 1 })}
                  </span>
                  <Badge variant={badge.variant} text={t(badge.labelKey)} />
                </span>
                {summary && (
                  <span className="units-list__item-meta">{summary}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {hasNextPage && (
        <Button
          type="button"
          className="btn btn-outline btn-sm btn-full"
          disabled={isLoadingMore}
          onClick={onLoadMore}
          label={isLoadingMore ? t("loadingMore") : t("loadMore")}
        />
      )}
    </aside>
  );
}
