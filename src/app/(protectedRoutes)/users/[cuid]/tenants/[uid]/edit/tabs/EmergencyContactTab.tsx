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
        <FormField>
          <FormLabel htmlFor="emergencyName" label="Name" />
          <FormInput
            id="emergencyName"
            type="text"
            name="tenantInfo.emergencyContact.name"
            placeholder="Enter name"
            {...tenantForm.getInputProps("tenantInfo.emergencyContact.name")}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="emergencyPhone" label="Phone" />
          <FormInput
            id="emergencyPhone"
            type="tel"
            name="tenantInfo.emergencyContact.phone"
            placeholder="Enter phone"
            {...tenantForm.getInputProps("tenantInfo.emergencyContact.phone")}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="emergencyRelationship" label="Relationship" />
          <FormInput
            id="emergencyRelationship"
            type="text"
            name="tenantInfo.emergencyContact.relationship"
            placeholder="Enter relationship"
            {...tenantForm.getInputProps(
              "tenantInfo.emergencyContact.relationship"
            )}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="emergencyEmail" label="Email" />
          <FormInput
            id="emergencyEmail"
            type="email"
            name="tenantInfo.emergencyContact.email"
            placeholder="Enter email"
            {...tenantForm.getInputProps("tenantInfo.emergencyContact.email")}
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
