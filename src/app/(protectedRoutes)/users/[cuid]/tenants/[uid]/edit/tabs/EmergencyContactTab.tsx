import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout";
import { PanelsWrapper, Panel } from "@components/Panel";
import { TenantFormValues } from "@validations/tenant.validations";
import { FormField, FormInput, FormLabel } from "@components/FormElements";

interface EmergencyContactTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
  hideHeader?: boolean;
}

export const EmergencyContactTab: React.FC<EmergencyContactTabProps> = ({
  tenantForm,
  hideHeader = false,
}) => {
  const fields = (
    <>
      <div className="form-fields">
        <FormField
          error={{
            msg:
              (tenantForm.errors[
                "tenantInfo.emergencyContact.name"
              ] as string) || "",
            touched: tenantForm.isTouched("tenantInfo.emergencyContact.name"),
          }}
        >
          <FormLabel htmlFor="emergencyName" label="Name" />
          <FormInput
            id="emergencyName"
            type="text"
            name="tenantInfo.emergencyContact.name"
            placeholder="Enter name"
            value={tenantForm.values.tenantInfo.emergencyContact?.name ?? ""}
            onChange={(e) =>
              tenantForm.setFieldValue(
                "tenantInfo.emergencyContact.name",
                e.target.value
              )
            }
            onBlur={() =>
              tenantForm.validateField("tenantInfo.emergencyContact.name")
            }
            hasError={!!tenantForm.errors["tenantInfo.emergencyContact.name"]}
          />
        </FormField>

        <FormField
          error={{
            msg:
              (tenantForm.errors[
                "tenantInfo.emergencyContact.phone"
              ] as string) || "",
            touched: tenantForm.isTouched("tenantInfo.emergencyContact.phone"),
          }}
        >
          <FormLabel htmlFor="emergencyPhone" label="Phone" />
          <FormInput
            id="emergencyPhone"
            type="tel"
            name="tenantInfo.emergencyContact.phone"
            placeholder="Enter phone"
            value={tenantForm.values.tenantInfo.emergencyContact?.phone ?? ""}
            onChange={(e) =>
              tenantForm.setFieldValue(
                "tenantInfo.emergencyContact.phone",
                e.target.value
              )
            }
            onBlur={() =>
              tenantForm.validateField("tenantInfo.emergencyContact.phone")
            }
            hasError={!!tenantForm.errors["tenantInfo.emergencyContact.phone"]}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg:
              (tenantForm.errors[
                "tenantInfo.emergencyContact.relationship"
              ] as string) || "",
            touched: tenantForm.isTouched(
              "tenantInfo.emergencyContact.relationship"
            ),
          }}
        >
          <FormLabel htmlFor="emergencyRelationship" label="Relationship" />
          <FormInput
            id="emergencyRelationship"
            type="text"
            name="tenantInfo.emergencyContact.relationship"
            placeholder="Enter relationship"
            value={
              tenantForm.values.tenantInfo.emergencyContact?.relationship ?? ""
            }
            onChange={(e) =>
              tenantForm.setFieldValue(
                "tenantInfo.emergencyContact.relationship",
                e.target.value
              )
            }
            onBlur={() =>
              tenantForm.validateField(
                "tenantInfo.emergencyContact.relationship"
              )
            }
            hasError={
              !!tenantForm.errors["tenantInfo.emergencyContact.relationship"]
            }
          />
        </FormField>

        <FormField
          error={{
            msg:
              (tenantForm.errors[
                "tenantInfo.emergencyContact.email"
              ] as string) || "",
            touched: tenantForm.isTouched("tenantInfo.emergencyContact.email"),
          }}
        >
          <FormLabel htmlFor="emergencyEmail" label="Email" />
          <FormInput
            id="emergencyEmail"
            type="email"
            name="tenantInfo.emergencyContact.email"
            placeholder="Enter email"
            value={tenantForm.values.tenantInfo.emergencyContact?.email ?? ""}
            onChange={(e) =>
              tenantForm.setFieldValue(
                "tenantInfo.emergencyContact.email",
                e.target.value
              )
            }
            onBlur={() =>
              tenantForm.validateField("tenantInfo.emergencyContact.email")
            }
            hasError={!!tenantForm.errors["tenantInfo.emergencyContact.email"]}
          />
        </FormField>
      </div>
    </>
  );

  return (
    <PanelsWrapper>
      <Panel>
        {hideHeader ? (
          <div className="form-section_content">{fields}</div>
        ) : (
          <FormSection
            title="Emergency Contact"
            description="Emergency contact information"
          >
            {fields}
          </FormSection>
        )}
      </Panel>
    </PanelsWrapper>
  );
};
