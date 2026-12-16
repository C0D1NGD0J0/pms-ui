"use client";
import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout";
import { InvitationFormValues } from "@validations/invitation.validations";
import {
  FormLabel,
  FormField,
  Checkbox,
  Select,
} from "@components/FormElements";

interface OwnerDetailsTabProps {
  unitOptions: { value: string; label: string }[];
  propertyOptions: { value: string; label: string }[];
  formData: UseFormReturnType<InvitationFormValues>;
  onFieldChange: (field: string, value: unknown) => void;
  isLoadingProperties: boolean;
  isLoadingUnits: boolean;
  cuid: string;
}

/** The unit an outside owner owns, and whether to bill them for the building's services. */
export const OwnerDetailsTab: React.FC<OwnerDetailsTabProps> = ({
  isLoadingProperties,
  propertyOptions,
  isLoadingUnits,
  onFieldChange,
  unitOptions,
  formData,
  cuid,
}) => {
  const ownerInfo = formData.values?.ownerInfo;
  const propertyId = ownerInfo?.propertyId ?? "";
  const errorFor = (path: string) => ({
    msg: (formData.errors[path] as string) ?? "",
    touched: !!formData.errors[path],
  });

  return (
    <FormSection
      title="Unit Owned"
      description="The unit this owner owns in a building you manage"
    >
      <div className="form-fields">
        <FormField error={errorFor("ownerInfo.propertyId")}>
          <FormLabel htmlFor="ownerPropertyId" label="Property" required />
          <Select
            id="ownerPropertyId"
            name="ownerPropertyId"
            value={propertyId}
            onChange={(
              value: string | React.ChangeEvent<HTMLSelectElement>
            ) => {
              onFieldChange(
                "ownerInfo.propertyId",
                typeof value === "string" ? value : value.target.value
              );
              // Units belong to a property, so a new property clears the unit
              onFieldChange("ownerInfo.unitId", "");
            }}
            options={[
              {
                value: "",
                label: isLoadingProperties
                  ? "Loading properties…"
                  : "Select property",
              },
              ...propertyOptions,
            ]}
          />
        </FormField>

        <FormField error={errorFor("ownerInfo.unitId")}>
          <FormLabel htmlFor="ownerUnitId" label="Unit" required />
          <Select
            id="ownerUnitId"
            name="ownerUnitId"
            value={ownerInfo?.unitId ?? ""}
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              onFieldChange(
                "ownerInfo.unitId",
                typeof value === "string" ? value : value.target.value
              )
            }
            options={[
              {
                value: "",
                label: isLoadingUnits ? "Loading units…" : "Select unit",
              },
              ...unitOptions,
            ]}
            disabled={!propertyId}
          />
          {/* The unit must exist before its owner can be invited */}
          {propertyId && (
            <Link
              href={`/properties/${cuid}/${propertyId}/edit?activeTab=units`}
              className="text-primary"
            >
              <Icon name="bx-plus" /> Unit not listed? Add it to the property
            </Link>
          )}
        </FormField>

        <FormField>
          <Checkbox
            id="enableFacilityBilling"
            name="enableFacilityBilling"
            checked={ownerInfo?.enableFacilityBilling ?? true}
            onChange={(e) =>
              onFieldChange("ownerInfo.enableFacilityBilling", e.target.checked)
            }
            label="Bill this owner for facility charges once they accept"
          />
        </FormField>
      </div>
    </FormSection>
  );
};
