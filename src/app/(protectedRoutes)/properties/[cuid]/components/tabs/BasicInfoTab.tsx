"use client";
import React from "react";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { getComponentValue } from "@components/FormElements/GooglePlacesAutocomplete";
import {
  EditPropertyFormValues,
  PropertyFormValues,
} from "@interfaces/property.interface";
import {
  GooglePlacesAutocomplete,
  MultiSelect,
  FormField,
  FormLabel,
  FormInput,
  Select,
} from "@components/FormElements";

interface Props {
  permission?: ReturnType<typeof useUnifiedPermissions>;
  canEditProperty?: boolean;
  /** True when the property has had at least one non-draft lease — locks address and propertyType */
  hasLeaseHistory?: boolean;
  /** Editing an existing property, where a staff member's address change waits for approval */
  isEditing?: boolean;
  saveAddress: (address: EditPropertyFormValues["address"]) => void;
  propertyForm: UseFormReturnType<PropertyFormValues | EditPropertyFormValues>;
  propertyManagers: { value: string; label: string }[];
  propertyTypeOptions: { value: string; label: string }[];
  propertyStatusOptions: { value: string; label: string }[];
  handleOnChange: (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | string
  ) => void;
}

export function BasicInfoTab({
  propertyForm: form,
  saveAddress,
  propertyManagers,
  propertyTypeOptions,
  propertyStatusOptions,
  handleOnChange,
  permission,
  canEditProperty,
  hasLeaseHistory = false,
  isEditing = false,
}: Props) {
  const t = useTranslations("properties");
  const tf = useTranslations("common.form");

  let addressHint = t("form.addressHint");
  if (hasLeaseHistory) {
    addressHint = t("form.addressLockedByLeases");
  } else if (isEditing && !permission?.isManagerOrAbove) {
    addressHint = t("form.addressNeedsApproval");
  }

  return (
    <>
      <div className="form-content">
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["name"] as string) || "",
              touched: form.isTouched("name"),
            }}
          >
            <FormLabel htmlFor="name" label={t("form.name")} required />
            <FormInput
              id="name"
              name="name"
              required
              disabled={canEditProperty === false}
              value={form.values.name}
              onChange={handleOnChange}
              hasError={!!form.errors.name}
              placeholder="Enter property name"
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["propertyType"] as string) || "",
              touched: form.isTouched("propertyType"),
            }}
          >
            <FormLabel htmlFor="propertyType" label={t("form.type")} required />
            <Select
              id="propertyType"
              name="propertyType"
              onChange={handleOnChange}
              options={propertyTypeOptions}
              placeholder="Select property type"
              value={form.values.propertyType || ""}
              disabled={hasLeaseHistory}
            />
          </FormField>
          <FormField
            error={{
              msg: (form.errors["operationalStatus"] as string) || "",
              touched: form.isTouched("operationalStatus"),
            }}
          >
            <FormLabel
              htmlFor="operationalStatus"
              label={t("form.status")}
              required
              tooltip="Controls whether the property is available for new leases or undergoing maintenance/construction"
            />
            <Select
              id="operationalStatus"
              name="operationalStatus"
              onChange={handleOnChange}
              placeholder="Select status"
              options={propertyStatusOptions}
              value={form.values.operationalStatus || ""}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["managedBy"] as string) || "",
              touched: form.isTouched("managedBy"),
            }}
            hideChildren={!permission?.isAdmin}
          >
            <FormLabel
              htmlFor="managedBy"
              label={t("form.managedBy")}
              tooltip="The property manager responsible for this property. They will be the default lease signer"
            />
            <Select
              id="managedBy"
              name="managedBy"
              value={(form.values.managedBy as unknown as string) || ""}
              onChange={handleOnChange}
              options={propertyManagers}
              placeholder="Assign property manager"
            />
          </FormField>
          <FormField hideChildren={!permission?.isAdmin}>
            <FormLabel
              htmlFor="assignedStaff"
              label={`Assigned Staff (${form.values.assignedStaff?.length || 0}/10)`}
              tooltip="Staff members with access to this property. Maximum of 10 per property"
            />
            <MultiSelect
              id="assignedStaff"
              name="assignedStaff"
              value={form.values.assignedStaff || []}
              onChange={(val) => form.setFieldValue("assignedStaff", val)}
              options={propertyManagers.filter(
                (m) => m.value !== (form.values.managedBy as unknown as string)
              )}
              placeholder="Search and select staff members..."
              maxValues={10}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["yearBuilt"] as string) || "",
              touched: form.isTouched("yearBuilt"),
            }}
          >
            <FormLabel
              htmlFor="yearBuilt"
              label={t("form.yearBuilt")}
              tooltip="Supports future dates for properties under construction"
            />
            <FormInput
              id="yearBuilt"
              name="yearBuilt"
              type="number"
              value={form.values.yearBuilt}
              onChange={handleOnChange}
              placeholder="Enter year built"
              min="1800"
              max={new Date().getFullYear() + 10}
              hasError={false}
            />
          </FormField>
        </div>
      </div>

      <div className="form-content">
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["address.fullAddress"] as string) || "",
              touched: form.isTouched("address.fullAddress"),
            }}
          >
            <FormLabel htmlFor="address" label={t("form.address")} required />
            <GooglePlacesAutocomplete
              id="address"
              disabled={hasLeaseHistory}
              onChange={handleOnChange}
              name="address.fullAddress"
              placeholder="Enter street address"
              value={form.values.address.fullAddress || ""}
              onPlaceSelected={(place) => {
                if (!place || !place.address_components) return;

                const addressComponents = place.address_components;
                const unitNumber = form.values.address.unitNumber || "";
                const address = {
                  fullAddress: place.formatted_address,
                  city:
                    getComponentValue(addressComponents, "locality") ||
                    getComponentValue(addressComponents, "postal_town"),
                  state: getComponentValue(
                    addressComponents,
                    "administrative_area_level_1"
                  ),
                  street: getComponentValue(addressComponents, "route"),
                  country: getComponentValue(addressComponents, "country"),
                  postCode:
                    getComponentValue(
                      addressComponents,
                      "postal_code"
                    )?.toString() ?? "",
                  coordinates: [
                    place.geometry.location.lat(),
                    place.geometry.location.lng(),
                  ],
                  streetNumber:
                    addressComponents[0]?.long_name?.toString() ?? "",
                  unitNumber,
                };
                saveAddress(address);
              }}
              hasError={!!form.errors["address.fullAddress"]}
            />
            <small className="field-hint">{addressHint}</small>
          </FormField>
        </div>
        {form.values.address.unitNumber && (
          <div className="form-fields">
            <FormField
              error={{
                msg: (form.errors["address.unitNumber"] as string) || "",
                touched: form.isTouched("address.unitNumber"),
              }}
            >
              <FormLabel
                htmlFor="unitNumber"
                label="Unit/Apartment (optional)"
              />
              <FormInput
                id="unitNumber"
                name="address.unitNumber"
                type="text"
                value={form.values.address.unitNumber || ""}
                readOnly
                disabled
                placeholder="Enter unit or apartment number"
                hasError={!!form.errors["address.unitNumber"]}
              />
            </FormField>
          </div>
        )}

        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["address.city"] as string) || "",
              touched: form.isTouched("address.city"),
            }}
          >
            <FormLabel htmlFor="city" label={tf("city")} />
            <FormInput
              readOnly
              id="city"
              type="text"
              name="address.city"
              placeholder="Enter city"
              value={form.values.address.city || ""}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="stateProvince" label={tf("province")} />
            <FormInput
              readOnly
              type="text"
              id="stateProvince"
              name="address.state"
              value={form.values.address.state || ""}
              placeholder="Enter state/province"
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="postalCode" label={tf("postalCode")} />
            <FormInput
              readOnly
              type="text"
              id="postalCode"
              name="address.postCode"
              placeholder="Enter postal code"
              value={form.values.address.postCode || ""}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="country" label={tf("country")} />
            <FormInput
              disabled
              readOnly
              type="text"
              id="country"
              name="address.country"
              placeholder="Enter country"
              value={form.values.address.country || ""}
            />
          </FormField>
        </div>
      </div>
    </>
  );
}
