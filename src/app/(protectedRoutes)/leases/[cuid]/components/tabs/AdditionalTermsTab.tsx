import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import React, { useEffect, useState } from "react";
import { UTILITY_OPTIONS } from "@utils/constants";
import { useFeatureAccess } from "@hooks/useFeatureAccess";
import { LeaseFormValues, UtilityEnum } from "@interfaces/lease.interface";
import {
  FormField,
  FormLabel,
  FormInput,
  TextArea,
  Checkbox,
  Toggle,
  Button,
} from "@components/FormElements";

// The lease stores one entry per pet type; older leases may hold the typed text
const toPetTypeList = (types?: string[] | string): string[] =>
  (Array.isArray(types) ? types : (types ?? "").split(","))
    .map((type) => type.trim())
    .filter(Boolean);

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  handleUtilityToggle: (utility: UtilityEnum, checked: boolean) => void;
}

export const AdditionalTermsTab = ({
  leaseForm,
  handleOnChange,
  handleUtilityToggle,
}: Props) => {
  const t = useTranslations();
  const tl = useTranslations("leases");
  const tUpgrade = useTranslations("common.upgrade");
  const inspectionAccess = useFeatureAccess("inspectionService");
  const petPolicyAllowed = leaseForm.values.petPolicy?.allowed || false;

  // The box keeps what is typed (so "Dogs, " can be typed); the form holds the clean list
  const formPetTypes = leaseForm.values.petPolicy?.types;
  const [petTypesText, setPetTypesText] = useState(() =>
    toPetTypeList(formPetTypes).join(", ")
  );
  useEffect(() => {
    // Follow values loaded into the form (edit, duplicate). Typing updates the box and the
    // form together, so their lists already match and what was typed is left alone.
    const formList = toPetTypeList(formPetTypes);
    if (
      JSON.stringify(formList) !== JSON.stringify(toPetTypeList(petTypesText))
    ) {
      setPetTypesText(formList.join(", "));
    }
  }, [formPetTypes, petTypesText]);

  const handlePetTypesChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPetTypesText(event.target.value);
    leaseForm.setFieldValue(
      "petPolicy.types",
      toPetTypeList(event.target.value)
    );
  };

  return (
    <>
      {/* Utilities Section */}
      <div className="mb-4">
        <h4 className="mb-2">{tl("form.utilitiesIncluded")}</h4>
        <div className="utilities-grid">
          {UTILITY_OPTIONS.map((utility) => (
            <FormField
              key={utility.value}
              error={{
                msg: "",
                touched: false,
              }}
            >
              <Checkbox
                id={`utility-${utility.value}`}
                name={`utilitiesIncluded.${utility.value}`}
                label={utility.labelKey ? t(utility.labelKey) : utility.value}
                checked={
                  leaseForm.values.utilitiesIncluded?.includes(
                    utility.value as any
                  ) || false
                }
                onChange={(e) =>
                  handleUtilityToggle(utility.value, e.target.checked)
                }
              />
            </FormField>
          ))}
        </div>
      </div>

      {/* Pet Policy Section */}
      <div className="mb-4">
        <h4 className="mb-2">{tl("form.petPolicy")}</h4>
        <div className="toggle-container">
          <div className="toggle-label">
            <h4>{tl("form.petsAllowed")}</h4>
            <p>{tl("form.allowPetsDesc")}</p>
          </div>
          <Toggle
            id="petPolicyAllowed"
            name="petPolicy.allowed"
            initialState={petPolicyAllowed}
            onChange={(checked) => handleOnChange(checked, "petPolicy.allowed")}
          />
        </div>

        {petPolicyAllowed && (
          <>
            <div className="form-fields">
              <FormField
                error={{
                  msg: (leaseForm.errors["petPolicy.maxPets"] as string) || "",
                  touched: leaseForm.isTouched("petPolicy.maxPets"),
                }}
              >
                <FormLabel htmlFor="maxPets" label={tl("form.maxPets")} />
                <FormInput
                  id="maxPets"
                  name="petPolicy.maxPets"
                  type="number"
                  onChange={handleOnChange}
                  placeholder="Enter max number of pets"
                  value={leaseForm.values.petPolicy?.maxPets?.toString() || ""}
                  hasError={!!leaseForm.errors["petPolicy.maxPets"]}
                  min="1"
                />
              </FormField>
              <FormField
                error={{
                  msg: (leaseForm.errors["petPolicy.types"] as string) || "",
                  touched: leaseForm.isTouched("petPolicy.types"),
                }}
              >
                <FormLabel
                  htmlFor="petTypes"
                  label={tl("form.allowedPetTypes")}
                />
                <FormInput
                  id="petTypes"
                  name="petPolicy.types"
                  type="text"
                  onChange={handlePetTypesChange}
                  placeholder="e.g., Dogs, Cats"
                  value={petTypesText}
                  hasError={!!leaseForm.errors["petPolicy.types"]}
                />
              </FormField>
            </div>

            <div className="form-fields">
              <FormField
                error={{
                  msg: (leaseForm.errors["petPolicy.deposit"] as string) || "",
                  touched: leaseForm.isTouched("petPolicy.deposit"),
                }}
              >
                <FormLabel htmlFor="petDeposit" label={tl("form.petDeposit")} />
                <FormInput
                  id="petDeposit"
                  name="petPolicy.deposit"
                  type="number"
                  onChange={handleOnChange}
                  placeholder="Enter pet deposit amount"
                  value={leaseForm.values.petPolicy?.deposit?.toString() || ""}
                  hasError={!!leaseForm.errors["petPolicy.deposit"]}
                  min="0"
                  step="0.01"
                />
              </FormField>
              <FormField
                error={{
                  msg:
                    (leaseForm.errors["petPolicy.monthlyFee"] as string) || "",
                  touched: leaseForm.isTouched("petPolicy.monthlyFee"),
                }}
              >
                <FormLabel
                  htmlFor="petMonthlyFee"
                  label={tl("form.monthlyPetFee")}
                />
                <FormInput
                  id="petMonthlyFee"
                  name="petPolicy.monthlyFee"
                  type="number"
                  onChange={handleOnChange}
                  placeholder="Enter monthly pet fee"
                  value={
                    leaseForm.values.petPolicy?.monthlyFee?.toString() || ""
                  }
                  hasError={!!leaseForm.errors["petPolicy.monthlyFee"]}
                  min="0"
                  step="0.01"
                />
              </FormField>
            </div>
          </>
        )}
      </div>

      {/* Document Inclusions Section */}
      <div className="mb-4">
        <h4 className="mb-2">Lease Document Inclusions</h4>
        <div className="toggle-container">
          <div className="toggle-label">
            <h4>{tl("additionalTerms.includeManagementFee")}</h4>
            <p>{tl("additionalTerms.includeManagementFeeDesc")}</p>
          </div>
          <Toggle
            id="includeManagementFee"
            name="includeManagementFee"
            initialState={leaseForm.values.includeManagementFee || false}
            onChange={(checked) =>
              handleOnChange(checked, "includeManagementFee")
            }
          />
        </div>
        <div className="toggle-container mt-2">
          <div className="toggle-label">
            <h4>{tl("additionalTerms.includeParkingInfo")}</h4>
            <p>{tl("additionalTerms.includeParkingInfoDesc")}</p>
          </div>
          <Toggle
            id="includeParkingInfo"
            name="includeParkingInfo"
            initialState={leaseForm.values.includeParkingInfo || false}
            onChange={(checked) =>
              handleOnChange(checked, "includeParkingInfo")
            }
          />
        </div>
      </div>

      {/* Inspection Settings */}
      {inspectionAccess.visible && (
        <div>
          <h4 className="mb-2">{tl("additionalTerms.inspectionSettings")}</h4>
          {inspectionAccess.locked && (
            <Button
              className="btn-text"
              onClick={inspectionAccess.promptUpgrade}
              label={tUpgrade("unlockHint")}
              icon={<Icon name="bx-lock-alt" />}
              iconPosition="right"
            />
          )}
          <div className="toggle-container mt-2">
            <div className="toggle-label">
              <h4>{tl("additionalTerms.autoScheduleMoveIn")}</h4>
              <p>{tl("additionalTerms.autoScheduleMoveInDesc")}</p>
            </div>
            <Toggle
              id="autoScheduleInspection.moveIn"
              name="autoScheduleInspection.moveIn"
              initialState={
                inspectionAccess.included &&
                (leaseForm.values.autoScheduleInspection?.moveIn ?? true)
              }
              disabled={inspectionAccess.locked}
              onChange={(checked) =>
                handleOnChange(checked, "autoScheduleInspection.moveIn")
              }
            />
          </div>
          <div className="toggle-container mt-2">
            <div className="toggle-label">
              <h4>{tl("additionalTerms.autoScheduleMoveOut")}</h4>
              <p>{tl("additionalTerms.autoScheduleMoveOutDesc")}</p>
            </div>
            <Toggle
              id="autoScheduleInspection.moveOut"
              name="autoScheduleInspection.moveOut"
              initialState={
                inspectionAccess.included &&
                (leaseForm.values.autoScheduleInspection?.moveOut ?? false)
              }
              disabled={inspectionAccess.locked}
              onChange={(checked) =>
                handleOnChange(checked, "autoScheduleInspection.moveOut")
              }
            />
          </div>
        </div>
      )}

      {/* Internal Notes Section */}
      <div>
        <h4 className="mb-2">Internal Notes</h4>
        <div className="form-fields">
          <FormField
            error={{
              msg: (leaseForm.errors.internalNotes as string) || "",
              touched: leaseForm.isTouched("internalNotes"),
            }}
          >
            <FormLabel htmlFor="internalNotes" label={tl("form.notes")} />
            <TextArea
              id="internalNotes"
              name="internalNotes"
              onChange={handleOnChange}
              placeholder="Add any internal notes about this lease (for internal use only)..."
              value={
                typeof leaseForm.values.internalNotes === "string"
                  ? leaseForm.values.internalNotes
                  : ""
              }
              rows={4}
              maxLength={2000}
            />
            <p className="muted mt-1 text-small text-right">
              {typeof leaseForm.values.internalNotes === "string"
                ? leaseForm.values.internalNotes?.length || 0
                : 0}{" "}
              / 2000 characters
            </p>
          </FormField>
        </div>
      </div>
    </>
  );
};
