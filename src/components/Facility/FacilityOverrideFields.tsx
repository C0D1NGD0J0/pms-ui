import React, { ChangeEvent } from "react";
import { centsToDollarAmount } from "@utils/currencyMapper";
import { FormField, FormLabel, FormInput } from "@components/FormElements";

export interface FacilityOverrideField {
  // The property's amount, shown as the placeholder so an empty box means "use it"
  defaultAmountInCents?: number;
  value: number | "";
  itemKey: string;
  error?: string;
  label: string;
}

interface FacilityOverrideFieldsProps {
  onChange: (itemKey: string, value: string) => void;
  fields: FacilityOverrideField[];
  disabled?: boolean;
  hint?: string;
}

/** Per-item amounts that replace the property's facility amounts for one wallet. */
export function FacilityOverrideFields({
  onChange,
  disabled,
  fields,
  hint,
}: FacilityOverrideFieldsProps) {
  return (
    <>
      {fields.map((field) => (
        <div className="form-fields" key={field.itemKey}>
          <FormField error={{ msg: field.error ?? "", touched: !!field.error }}>
            <FormLabel
              htmlFor={`facility-${field.itemKey}`}
              label={field.label}
            />
            <FormInput
              type="number"
              id={`facility-${field.itemKey}`}
              name={`facility-${field.itemKey}`}
              value={field.value}
              placeholder={
                field.defaultAmountInCents === undefined
                  ? ""
                  : String(centsToDollarAmount(field.defaultAmountInCents))
              }
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                onChange(field.itemKey, e.target.value)
              }
              disabled={disabled}
              min="0"
              step="0.01"
            />
            {hint && <span className="field-hint">{hint}</span>}
          </FormField>
        </div>
      ))}
    </>
  );
}
