"use client";
import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout";
import { useFeatureAccess } from "@hooks/useFeatureAccess";
import { useFacilityAccess } from "@hooks/useFacilityAccess";
import { InvitationFormValues } from "@validations/invitation.validations";
import {
  FormLabel,
  FormField,
  Checkbox,
  Button,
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
  const t = useTranslations("users.invitePage.owner");
  const tAll = useTranslations();
  const tUpgrade = useTranslations("common.upgrade");
  const { walletOn } = useFacilityAccess();
  const facilityAccess = useFeatureAccess("facilityWallet");
  const errorFor = (path: string) => {
    const message = formData.errors[path] as string | undefined;
    return { msg: message ? tAll(message) : "", touched: !!message };
  };

  return (
    <FormSection title={t("title")} description={t("description")}>
      <div className="form-fields">
        <FormField error={errorFor("ownerInfo.propertyId")}>
          <FormLabel htmlFor="ownerPropertyId" label={t("property")} required />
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
                  ? t("loadingProperties")
                  : t("selectProperty"),
              },
              ...propertyOptions,
            ]}
          />
        </FormField>

        <FormField error={errorFor("ownerInfo.unitId")}>
          <FormLabel htmlFor="ownerUnitId" label={t("unit")} required />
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
                label: isLoadingUnits ? t("loadingUnits") : t("selectUnit"),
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
              <Icon name="bx-plus" /> {t("addMissingUnit")}
            </Link>
          )}
        </FormField>

        {walletOn && (
          <FormField>
            <Checkbox
              id="enableFacilityBilling"
              name="enableFacilityBilling"
              checked={ownerInfo?.enableFacilityBilling ?? true}
              onChange={(e) =>
                onFieldChange(
                  "ownerInfo.enableFacilityBilling",
                  e.target.checked
                )
              }
              label={t("enableBilling")}
            />
          </FormField>
        )}
        {!walletOn && facilityAccess.locked && (
          <FormField>
            <Checkbox
              id="enableFacilityBilling"
              name="enableFacilityBilling"
              checked={false}
              onChange={() => undefined}
              label={t("enableBilling")}
              disabled
            />
            <Button
              className="btn-text"
              onClick={facilityAccess.promptUpgrade}
              label={tUpgrade("unlockHint")}
              icon={<Icon name="bx-lock-alt" />}
              iconPosition="right"
            />
          </FormField>
        )}
      </div>
    </FormSection>
  );
};
