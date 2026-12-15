import React from "react";
import { useTranslations } from "next-intl";
import { UnitFormValues } from "@interfaces/unit.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
} from "@components/FormElements";

interface Props {
  unit: UnitFormValues;
  errors: Record<string, any>;
  isTouched: (field: string) => boolean;
  // Turns the owner details on (empty contact) or off (no owner)
  onOwnedExternallyChange: (ownedExternally: boolean) => void;
  onFieldChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => void;
}

/**
 * A unit owned by someone else in a building the PM manages. Its owner is billed for the
 * building's services instead of a tenant paying rent, so rent becomes optional.
 */
export function UnitOwnerDetails({
  unit,
  errors,
  isTouched,
  onFieldChange,
  onOwnedExternallyChange,
}: Props) {
  const t = useTranslations("properties");
  const owner = unit.unitOwner;

  const fieldError = (path: string) => ({
    msg: (errors[path] as string) || "",
    touched: isTouched(path),
  });

  return (
    <>
      <div className="form-fields">
        <FormField>
          <Checkbox
            id="unit-owned-externally"
            name="ownedExternally"
            checked={!!owner}
            onChange={(e) => onOwnedExternallyChange(e.target.checked)}
            label={t("units.ownedExternally")}
          />
          <span className="text-muted">{t("units.ownedExternallyHint")}</span>
        </FormField>
      </div>

      {owner && (
        <div className="form-fields">
          <FormField error={fieldError("unitOwner.name")}>
            <FormLabel
              htmlFor="unit-owner-name"
              label={t("units.ownerName")}
              required
            />
            <FormInput
              id="unit-owner-name"
              name="unitOwner.name"
              value={owner.name}
              onChange={onFieldChange}
              hasError={!!errors["unitOwner.name"]}
            />
          </FormField>
          <FormField error={fieldError("unitOwner.email")}>
            <FormLabel
              htmlFor="unit-owner-email"
              label={t("units.ownerEmail")}
            />
            <FormInput
              id="unit-owner-email"
              name="unitOwner.email"
              type="email"
              value={owner.email ?? ""}
              onChange={onFieldChange}
              hasError={!!errors["unitOwner.email"]}
            />
          </FormField>
          <FormField error={fieldError("unitOwner.phone")}>
            <FormLabel
              htmlFor="unit-owner-phone"
              label={t("units.ownerPhone")}
            />
            <FormInput
              id="unit-owner-phone"
              name="unitOwner.phone"
              value={owner.phone ?? ""}
              onChange={onFieldChange}
            />
          </FormField>
        </div>
      )}
    </>
  );
}
