"use client";
import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout";
import { OWNER_TYPE_OPTIONS } from "@utils/constants";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import {
  EditPropertyFormValues,
  PropertyFormValues,
} from "@interfaces/property.interface";
import {
  DatePicker,
  FormField,
  FormLabel,
  FormInput,
  TextArea,
  Toggle,
  Select,
} from "@components/FormElements";

interface Props {
  permission: ReturnType<typeof useUnifiedPermissions>;
  form: UseFormReturnType<PropertyFormValues | EditPropertyFormValues>;
  handleOnChange: (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | string,
    field?: string
  ) => void;
}

export function OwnerTab({ form, handleOnChange }: Props) {
  const ownerType = form.values.owner?.type || "company_owned";
  const isExternalOwner = ownerType === "external_owner";

  return (
    <>
      <FormSection title="Owner Details">
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["owner.type"] as string) || "",
              touched: form.isTouched("owner.type"),
            }}
          >
            <FormLabel
              htmlFor="ownerType"
              label="Ownership Type"
              tooltip="Company-owned properties are managed directly. External owners require management authorization"
            />
            <Select
              id="ownerType"
              name="owner.type"
              onChange={() => {}}
              disabled
              options={OWNER_TYPE_OPTIONS}
              value={ownerType}
            />
          </FormField>
          <FormField
            error={{
              msg: (form.errors["owner.name"] as string) || "",
              touched: form.isTouched("owner.name"),
            }}
          >
            <FormLabel htmlFor="ownerName" label="Owner Name" />
            <FormInput
              id="ownerName"
              name="owner.name"
              value={form.values.owner?.name || ""}
              onChange={handleOnChange}
              placeholder="Property owner name"
              hasError={!!form.errors["owner.name"]}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["owner.email"] as string) || "",
              touched: form.isTouched("owner.email"),
            }}
          >
            <FormLabel htmlFor="ownerEmail" label="Owner Email" />
            <FormInput
              id="ownerEmail"
              name="owner.email"
              type="email"
              value={form.values.owner?.email || ""}
              onChange={handleOnChange}
              placeholder="owner@example.com"
              hasError={!!form.errors["owner.email"]}
            />
          </FormField>
          <FormField
            error={{
              msg: (form.errors["owner.phone"] as string) || "",
              touched: form.isTouched("owner.phone"),
            }}
          >
            <FormLabel htmlFor="ownerPhone" label="Owner Phone" />
            <FormInput
              id="ownerPhone"
              name="owner.phone"
              value={form.values.owner?.phone || ""}
              onChange={handleOnChange}
              placeholder="Phone number"
              hasError={!!form.errors["owner.phone"]}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["owner.notes"] as string) || "",
              touched: form.isTouched("owner.notes"),
            }}
          >
            <FormLabel htmlFor="ownerNotes" label="Notes" />
            <TextArea
              id="ownerNotes"
              name="owner.notes"
              value={form.values.owner?.notes || ""}
              onChange={(e) => handleOnChange(e.target.value, "owner.notes")}
              placeholder="Additional notes about ownership"
              rows={3}
              maxLength={500}
            />
          </FormField>
        </div>
      </FormSection>

      {isExternalOwner && (
        <FormSection title="Management Authorization">
          <div className="toggle-container">
            <div className="toggle-label">
              <h4>Authorization Active</h4>
              <p>
                When disabled, management authorization is suspended and
                property operations are paused.
              </p>
            </div>
            <Toggle
              id="authIsActive"
              name="authorization.isActive"
              initialState={form.values.authorization?.isActive ?? true}
              onChange={(newState) =>
                form.setFieldValue("authorization.isActive", newState)
              }
            />
          </div>

          <div className="form-fields" style={{ maxWidth: "50%" }}>
            <FormField
              error={{
                msg: (form.errors["authorization.expiresAt"] as string) || "",
                touched: form.isTouched("authorization.expiresAt"),
              }}
            >
              <FormLabel
                htmlFor="authExpiresAt"
                label="Authorization Expiry"
                tooltip="Date when the management authorization agreement expires"
              />
              <DatePicker
                id="authExpiresAt"
                name="authorization.expiresAt"
                onChange={handleOnChange}
                placeholder="Select expiry date"
                value={form.values.authorization?.expiresAt || ""}
                hasError={!!form.errors["authorization.expiresAt"]}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg: (form.errors["authorization.notes"] as string) || "",
                touched: form.isTouched("authorization.notes"),
              }}
            >
              <FormLabel htmlFor="authNotes" label="Authorization Notes" />
              <TextArea
                id="authNotes"
                name="authorization.notes"
                value={form.values.authorization?.notes || ""}
                onChange={(e) =>
                  handleOnChange(e.target.value, "authorization.notes")
                }
                placeholder="Notes about management authorization"
                rows={3}
                maxLength={500}
              />
            </FormField>
          </div>
        </FormSection>
      )}
    </>
  );
}
