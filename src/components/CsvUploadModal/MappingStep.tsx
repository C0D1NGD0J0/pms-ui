import { useTranslations } from "next-intl";
import React, { ChangeEvent, useMemo } from "react";
import { ImportableCsvField } from "@interfaces/csv.interface";
import { SelectOptionGroup, Select } from "@components/FormElements/Select";

interface MappingStepProps {
  headers: string[];
  previewValues: Record<string, string>;
  fields: ImportableCsvField[];
  columnMapping: Record<string, string>;
  onChange: (header: string, fieldKey: string) => void;
  unmappedRequired: ImportableCsvField[];
}

export function MappingStep({
  headers,
  previewValues,
  fields,
  columnMapping,
  onChange,
  unmappedRequired,
}: MappingStepProps) {
  const t = useTranslations("common.csvUpload");
  const groupLabel = (group: string) =>
    t.has(`groups.${group}`) ? t(`groups.${group}`) : group;

  const groupedOptions: SelectOptionGroup[] = useMemo(() => {
    const byGroup = new Map<string, ImportableCsvField[]>();
    fields.forEach((field) => {
      const list = byGroup.get(field.group) || [];
      list.push(field);
      byGroup.set(field.group, list);
    });
    const fieldGroups = Array.from(byGroup.entries()).map(
      ([group, groupFields]) => ({
        label: groupLabel(group),
        options: groupFields.map((field) => ({
          value: field.key,
          label: field.required ? `${field.label} *` : field.label,
        })),
      })
    );
    return [
      { label: "", options: [{ value: "", label: t("mapping.skipColumn") }] },
      ...fieldGroups,
    ];
  }, [fields, t]);

  return (
    <div className="csv-wizard-step csv-mapping-step">
      <p className="csv-wizard-step__intro">{t("mapping.intro")}</p>

      {unmappedRequired.length > 0 && (
        <div className="csv-mapping-step__warning">
          {t("mapping.requiredMissing", {
            fields: unmappedRequired.map((f) => f.label).join(", "),
          })}
        </div>
      )}

      <div className="csv-mapping-table">
        <div className="csv-mapping-table__header">
          <span>{t("mapping.yourColumn")}</span>
          <span>{t("mapping.sampleValue")}</span>
          <span>{t("mapping.mapsTo")}</span>
        </div>
        {headers.map((header) => (
          <div key={header} className="csv-mapping-table__row">
            <span className="csv-mapping-table__source" title={header}>
              {header}
            </span>
            <span
              className="csv-mapping-table__sample"
              title={previewValues[header]}
            >
              {previewValues[header] || "—"}
            </span>
            <Select
              id={`mapping-${header}`}
              name={`mapping-${header}`}
              value={columnMapping[header] || ""}
              placeholder={t("mapping.skipColumn")}
              grouped
              options={[]}
              groupedOptions={groupedOptions}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                onChange(header, e.target.value)
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}
