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

const GROUP_LABELS: Record<string, string> = {
  basic: "Basic Info",
  address: "Address",
  specifications: "Specifications",
  fees: "Fees",
  utilities: "Utilities",
  amenities: "Amenities",
  owner: "Owner",
};

export function MappingStep({
  headers,
  previewValues,
  fields,
  columnMapping,
  onChange,
  unmappedRequired,
}: MappingStepProps) {
  const groupedOptions: SelectOptionGroup[] = useMemo(() => {
    const byGroup = new Map<string, ImportableCsvField[]>();
    fields.forEach((field) => {
      const list = byGroup.get(field.group) || [];
      list.push(field);
      byGroup.set(field.group, list);
    });
    const fieldGroups = Array.from(byGroup.entries()).map(
      ([group, groupFields]) => ({
        label: GROUP_LABELS[group] || group,
        options: groupFields.map((field) => ({
          value: field.key,
          label: field.required ? `${field.label} *` : field.label,
        })),
      })
    );
    return [
      { label: "", options: [{ value: "", label: "Skip this column" }] },
      ...fieldGroups,
    ];
  }, [fields]);

  return (
    <div className="csv-wizard-step csv-mapping-step">
      <p className="csv-wizard-step__intro">
        Match each column from your file to a field. We&rsquo;ve pre-filled our
        best guesses — adjust anything that&rsquo;s wrong, or skip columns you
        don&rsquo;t need.
      </p>

      {unmappedRequired.length > 0 && (
        <div className="csv-mapping-step__warning">
          Required and not yet mapped:{" "}
          {unmappedRequired.map((f) => f.label).join(", ")}
        </div>
      )}

      <div className="csv-mapping-table">
        <div className="csv-mapping-table__header">
          <span>Your Column</span>
          <span>Sample Value</span>
          <span>Maps To</span>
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
              placeholder="Skip this column"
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
