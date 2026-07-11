import React from "react";
import { useTranslations } from "next-intl";
import { UnitFormValues } from "@interfaces/unit.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  Select,
} from "@components/FormElements";

interface Props {
  customPrefix: string;
  errors: Record<string, any>;
  unit: UnitFormValues | null;
  isTouched: (field: string) => boolean;
  unitStatusOptions: { value: string; label: string }[];
  unitTypeOptions: { value: string; label: string }[];
  propertyManagers: { value: string; label: string }[];
  /** True when the unit has an active lease — locks unitNumber, floor, and unitType */
  isStructuralFieldLocked?: boolean;
  isFieldVisible: (
    fieldName: string,
    category?: "specifications" | "amenities" | "utilities" | "fees"
  ) => boolean;
  onFieldChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => void;
}

export function UnitBasicInfo({
  unit,
  errors,
  isTouched,
  onFieldChange,
  unitTypeOptions,
  unitStatusOptions,
  propertyManagers,
  isFieldVisible,
  isStructuralFieldLocked = false,
}: Props) {
  const t = useTranslations("properties");

  if (!unit) {
    return <div className="error-message">No unit selected</div>;
  }
  return (
    <>
      <div className="form-fields">
        <FormField
          error={{
            msg: (errors["unitNumber"] as string) || "",
            touched: isTouched("unitNumber"),
          }}
        >
          <FormLabel htmlFor="unit-number" label={t("units.unitNumber")} />
          <FormInput
            id="unit-number"
            name="unitNumber"
            value={unit.unitNumber}
            onChange={onFieldChange}
            hasError={!!errors["unitNumber"]}
            placeholder="Enter unit number or name (e.g., 101, A1, Suite 3)"
            disabled={isStructuralFieldLocked}
            readOnly={isStructuralFieldLocked}
          />
        </FormField>

        <FormField
          error={{
            msg: (errors["unitType"] as string) || "",
            touched: isTouched("unitType"),
          }}
        >
          <FormLabel htmlFor="unit-type" label={t("units.unitType")} />
          <Select
            id="unit-type"
            name="unitType"
            value={unit.unitType}
            onChange={onFieldChange}
            options={unitTypeOptions}
            placeholder="Select unit type"
            disabled={isStructuralFieldLocked}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (errors["specifications.totalArea"] as string) || "",
            touched: isTouched("specifications.totalArea"),
          }}
        >
          <FormLabel
            htmlFor="unit-size"
            label={`${t("units.unitSize")} (sq ft)`}
          />
          <FormInput
            type="number"
            id="unit-size"
            onChange={onFieldChange}
            placeholder="Enter unit area"
            name="specifications.totalArea"
            value={unit.specifications.totalArea}
            hasError={!!errors["specifications.totalArea"]}
          />
        </FormField>

        <FormField
          error={{
            msg: (errors["floor"] as string) || "",
            touched: isTouched("floor"),
          }}
        >
          <FormLabel htmlFor="unit-floor" label={t("form.floors")} />
          <FormInput
            id="unit-floor"
            name="floor"
            type="number"
            value={unit.floor}
            onChange={onFieldChange}
            hasError={!!errors["floor"]}
            placeholder="Enter floor or level"
            disabled={isStructuralFieldLocked}
            readOnly={isStructuralFieldLocked}
          />
        </FormField>
      </div>
      <div className="form-fields">
        {isFieldVisible("bedrooms", "specifications") && (
          <FormField
            error={{
              msg: (errors["specifications.bedrooms"] as string) || "",
              touched: isTouched("specifications.bedrooms"),
            }}
          >
            <FormLabel htmlFor="unit-bedrooms" label={t("form.bedrooms")} />
            <FormInput
              min="0"
              type="number"
              id="unit-bedrooms"
              onChange={onFieldChange}
              name="specifications.bedrooms"
              placeholder="Number of rooms"
              value={unit.specifications.bedrooms}
              hasError={!!errors["specifications.bedrooms"]}
            />
          </FormField>
        )}

        {isFieldVisible("bathrooms", "specifications") && (
          <FormField
            error={{
              msg: (errors["specifications.bathrooms"] as string) || "",
              touched: isTouched("specifications.bathrooms"),
            }}
          >
            <FormLabel htmlFor="unit-bathrooms" label={t("form.bathrooms")} />
            <FormInput
              min="0"
              step="0.5"
              type="number"
              id="unit-bathrooms"
              onChange={onFieldChange}
              name="specifications.bathrooms"
              placeholder="Number of bathrooms"
              value={unit.specifications.bathrooms}
              hasError={!!errors["specifications.bathrooms"]}
            />
          </FormField>
        )}
      </div>

      <div className="form-fields">
        {isFieldVisible("maxOccupants", "specifications") && (
          <FormField
            error={{
              msg: (errors["specifications.maxOccupants"] as string) || "",
              touched: isTouched("specifications.maxOccupants"),
            }}
          >
            <FormLabel
              htmlFor="unit-occupants"
              label={t("form.maxOccupants")}
            />
            <FormInput
              min="1"
              type="number"
              id="unit-occupants"
              onChange={onFieldChange}
              name="specifications.maxOccupants"
              value={unit.specifications.maxOccupants}
              placeholder="Maximum number of occupants"
              hasError={!!errors["specifications.maxOccupants"]}
            />
          </FormField>
        )}
        <FormField
          error={{
            msg: (errors["status"] as string) || "",
            touched: isTouched("status"),
          }}
        >
          <FormLabel htmlFor="unit-status" label={t("units.status")} />
          <Select
            id="unit-status"
            name="status"
            value={unit.status}
            onChange={onFieldChange}
            options={unitStatusOptions}
            placeholder="Select unit status"
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (errors["managedBy"] as string) || "",
            touched: isTouched("managedBy"),
          }}
        >
          <FormLabel htmlFor="managedBy" label={t("form.managedBy")} />
          <Select
            id="managedBy"
            name="managedBy"
            value={unit.managedBy || ""}
            onChange={onFieldChange}
            options={propertyManagers}
            placeholder="Assign unit manager"
          />
        </FormField>
      </div>
    </>
  );
}
