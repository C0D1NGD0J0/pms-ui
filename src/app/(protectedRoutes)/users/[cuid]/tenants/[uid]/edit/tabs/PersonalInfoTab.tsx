import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout";
import { PanelsWrapper, Panel } from "@components/Panel";
import { TenantFormValues } from "@validations/tenant.validations";
import {
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  TextArea,
} from "@components/FormElements";

interface PersonalInfoTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
  hideHeader?: boolean;
}

export const PersonalInfoTab: React.FC<PersonalInfoTabProps> = ({
  tenantForm,
  hideHeader = false,
}) => {
  const fields = (
    <>
      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="firstName" label="First Name" required />
          <FormInput
            id="firstName"
            type="text"
            name="personalInfo.firstName"
            placeholder="Enter first name"
            {...tenantForm.getInputProps("personalInfo.firstName")}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="lastName" label="Last Name" required />
          <FormInput
            id="lastName"
            type="text"
            name="personalInfo.lastName"
            placeholder="Enter last name"
            {...tenantForm.getInputProps("personalInfo.lastName")}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="email" label="Email" required />
          <FormInput
            id="email"
            type="email"
            name="personalInfo.email"
            placeholder="Enter email"
            {...tenantForm.getInputProps("personalInfo.email")}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="phoneNumber" label="Phone Number" />
          <FormInput
            id="phoneNumber"
            type="tel"
            name="personalInfo.phoneNumber"
            placeholder="Enter phone number"
            {...tenantForm.getInputProps("personalInfo.phoneNumber")}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="displayName" label="Display Name" />
          <FormInput
            id="displayName"
            type="text"
            name="personalInfo.displayName"
            placeholder="How you'd like to be addressed"
            {...tenantForm.getInputProps("personalInfo.displayName")}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="dob" label="Date of Birth" />
          <DatePicker
            id="dob"
            name="personalInfo.dob"
            value={tenantForm.values.personalInfo.dob || null}
            onChange={(val) =>
              tenantForm.setFieldValue("personalInfo.dob", val ?? "")
            }
            placeholder="Select date of birth"
            hasError={!!tenantForm.errors["personalInfo.dob"]}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="location" label="Location" />
          <FormInput
            id="location"
            type="text"
            name="personalInfo.location"
            placeholder="City, State or Country"
            {...tenantForm.getInputProps("personalInfo.location")}
          />
        </FormField>

        <FormField>
          <FormLabel htmlFor="headline" label="Headline" />
          <FormInput
            id="headline"
            type="text"
            name="personalInfo.headline"
            placeholder="A short description about yourself"
            {...tenantForm.getInputProps("personalInfo.headline")}
          />
        </FormField>
      </div>

      <FormField>
        <FormLabel htmlFor="bio" label="Bio" />
        <TextArea
          id="bio"
          name="personalInfo.bio"
          placeholder="Tell us a bit about yourself"
          value={tenantForm.values.personalInfo.bio ?? ""}
          onChange={(e) =>
            tenantForm.setFieldValue("personalInfo.bio", e.target.value)
          }
          rows={4}
          className={tenantForm.errors["personalInfo.bio"] ? "input-error" : ""}
        />
        {tenantForm.errors["personalInfo.bio"] && (
          <span className="form-error">
            {tenantForm.errors["personalInfo.bio"]}
          </span>
        )}
      </FormField>
    </>
  );

  return (
    <PanelsWrapper>
      <Panel>
        {hideHeader ? (
          <div className="form-section_content">{fields}</div>
        ) : (
          <FormSection
            title="Personal Information"
            description="Basic contact and identity details"
          >
            {fields}
          </FormSection>
        )}
      </Panel>
    </PanelsWrapper>
  );
};
