"use client";

import { z } from "zod";
import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { validatePhoneNumber } from "@utils/helpers";
import { FormSection } from "@components/FormLayout/formSection";
import { FormField, FormInput, FormLabel } from "@components/FormElements";

export const vendorProfileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  phoneNumber: z
    .string()
    .refine(
      (phoneNumber) => !phoneNumber || validatePhoneNumber(phoneNumber),
      "Please specify a valid phone number (include the international prefix)."
    )
    .optional()
    .default(""),
  displayName: z.string().optional().default(""),
  location: z.string().optional().default(""),
  headline: z.string().optional().default(""),
});

export type VendorPersonalInfoFormValues = z.infer<typeof vendorProfileSchema>;

interface PersonalInfoEditTabProps {
  form: UseFormReturnType<VendorPersonalInfoFormValues>;
  emailNotice?: React.ReactNode;
}

export const PersonalInfoEditTab: React.FC<PersonalInfoEditTabProps> = ({
  form,
  emailNotice,
}) => (
  <>
    <FormSection
      title="Personal Information"
      description="Update your personal contact details"
    >
      <div className="form-fields">
        <FormField
          error={{
            msg: (form.errors["firstName"] as string) || "",
            touched: form.isTouched("firstName"),
          }}
        >
          <FormLabel htmlFor="firstName" label="First Name *" />
          <FormInput
            id="firstName"
            type="text"
            name="firstName"
            placeholder="Enter first name"
            value={form.values.firstName}
            onChange={(e) => form.setFieldValue("firstName", e.target.value)}
            hasError={!!form.errors["firstName"]}
            required
          />
        </FormField>

        <FormField
          error={{
            msg: (form.errors["lastName"] as string) || "",
            touched: form.isTouched("lastName"),
          }}
        >
          <FormLabel htmlFor="lastName" label="Last Name *" />
          <FormInput
            id="lastName"
            type="text"
            name="lastName"
            placeholder="Enter last name"
            value={form.values.lastName}
            onChange={(e) => form.setFieldValue("lastName", e.target.value)}
            hasError={!!form.errors["lastName"]}
            required
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (form.errors["email"] as string) || "",
            touched: form.isTouched("email"),
          }}
        >
          <FormLabel htmlFor="email" label="Email Address *" />
          <FormInput
            id="email"
            type="email"
            name="email"
            placeholder="Enter email address"
            value={form.values.email}
            onChange={(e) => form.setFieldValue("email", e.target.value)}
            hasError={!!form.errors["email"]}
            required
          />
          {emailNotice}
        </FormField>

        <FormField
          error={{
            msg: (form.errors["phoneNumber"] as string) || "",
            touched: form.isTouched("phoneNumber"),
          }}
        >
          <FormLabel htmlFor="phoneNumber" label="Phone Number" />
          <FormInput
            id="phoneNumber"
            type="tel"
            name="phoneNumber"
            placeholder="Enter phone number"
            value={form.values.phoneNumber || ""}
            onChange={(e) => form.setFieldValue("phoneNumber", e.target.value)}
            hasError={!!form.errors["phoneNumber"]}
          />
        </FormField>
      </div>
    </FormSection>

    <FormSection
      title="Additional Details"
      description="Optional information for your profile"
    >
      <div className="form-fields">
        <FormField
          error={{
            msg: (form.errors["displayName"] as string) || "",
            touched: form.isTouched("displayName"),
          }}
        >
          <FormLabel htmlFor="displayName" label="Display Name" />
          <FormInput
            id="displayName"
            type="text"
            name="displayName"
            placeholder="Enter display name"
            value={form.values.displayName || ""}
            onChange={(e) => form.setFieldValue("displayName", e.target.value)}
            hasError={!!form.errors["displayName"]}
          />
        </FormField>

        <FormField
          error={{
            msg: (form.errors["location"] as string) || "",
            touched: form.isTouched("location"),
          }}
        >
          <FormLabel htmlFor="location" label="Location" />
          <FormInput
            id="location"
            type="text"
            name="location"
            placeholder="Enter your city or region"
            value={form.values.location || ""}
            onChange={(e) => form.setFieldValue("location", e.target.value)}
            hasError={!!form.errors["location"]}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (form.errors["headline"] as string) || "",
            touched: form.isTouched("headline"),
          }}
        >
          <FormLabel htmlFor="headline" label="Headline" />
          <FormInput
            id="headline"
            type="text"
            name="headline"
            placeholder="e.g. Licensed Electrician · 10+ years experience"
            value={form.values.headline || ""}
            onChange={(e) => form.setFieldValue("headline", e.target.value)}
            hasError={!!form.errors["headline"]}
          />
        </FormField>
      </div>
    </FormSection>
  </>
);

PersonalInfoEditTab.displayName = "PersonalInfoEditTab";
