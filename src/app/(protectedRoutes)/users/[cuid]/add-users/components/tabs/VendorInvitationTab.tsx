"use client";
import React from "react";
import { FormSection } from "@components/FormLayout";
import {
  FormInput,
  FormLabel,
  FormField,
  Select,
} from "@components/FormElements";
import {
  VENDOR_PRIMARY_SERVICE_OPTIONS,
  LEGAL_BUSINESS_TYPE_OPTIONS,
} from "@utils/constants";

import { VendorForm } from "./types";

interface VendorInvitationTabProps {
  form: VendorForm;
  messageCount?: number;
  collapsableSections?: boolean;
  onMessageCountChange?: (count: number) => void;
}

export const VendorInvitationTab = ({
  form,
  collapsableSections = false,
}: VendorInvitationTabProps) => {
  // Type-safe helpers to access vendor info from either form structure
  const getVendorInfo = () => {
    const values = form.values;
    return (
      (values as { vendorInfo?: Record<string, unknown> }).vendorInfo || {}
    );
  };

  const getVendorField = (field: string): string => {
    const vendorInfo = getVendorInfo();
    const value = vendorInfo[field];
    return typeof value === "string" ? value : "";
  };

  const getContactPerson = () => {
    const vendorInfo = getVendorInfo();
    const contactPerson = vendorInfo.contactPerson;
    return (contactPerson as Record<string, unknown>) || {};
  };

  const getContactField = (field: string): string => {
    const contactPerson = getContactPerson();
    const value = contactPerson[field];
    return typeof value === "string" ? value : "";
  };

  const setVendorField = (path: string, value: string) => {
    if ("setFieldValue" in form && typeof form.setFieldValue === "function") {
      (form.setFieldValue as (path: string, value: unknown) => void)(
        path,
        value
      );
    }
  };

  return (
    <>
      <FormSection
        title="Company Information"
        collapsable={collapsableSections}
        description="Basic vendor company details (optional)"
      >
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="companyName" label="Company Name" />
            <FormInput
              id="companyName"
              type="text"
              name="companyName"
              placeholder="Enter company name (optional)"
              value={getVendorField("companyName")}
              onChange={(e) =>
                setVendorField("vendorInfo.companyName", e.target.value)
              }
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="businessType" label="Business Type" />
            <Select
              id="businessType"
              name="businessType"
              value={getVendorField("businessType")}
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) =>
                setVendorField(
                  "vendorInfo.businessType",
                  typeof value === "string" ? value : value.target.value
                )
              }
              options={LEGAL_BUSINESS_TYPE_OPTIONS}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection
        title="Service Category"
        collapsable={collapsableSections}
        description="What type of service is this vendor being invited for?"
      >
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="primaryService" label="Primary Service" />
            <Select
              id="primaryService"
              name="primaryService"
              value={getVendorField("primaryService")}
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) =>
                setVendorField(
                  "vendorInfo.primaryService",
                  typeof value === "string" ? value : value.target.value
                )
              }
              options={VENDOR_PRIMARY_SERVICE_OPTIONS}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection
        title="Company Contact Person"
        collapsable={collapsableSections}
        description="The vendor company's designated point of contact — may differ from the invitee"
      >
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="contactName" label="Contact Name *" />
            <FormInput
              id="contactName"
              type="text"
              name="contactName"
              placeholder="Enter contact person name"
              value={getContactField("name")}
              onChange={(e) =>
                setVendorField("vendorInfo.contactPerson.name", e.target.value)
              }
              required
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="contactJobTitle" label="Job Title" />
            <FormInput
              id="contactJobTitle"
              type="text"
              name="contactJobTitle"
              placeholder="Enter job title (optional)"
              value={getContactField("jobTitle")}
              onChange={(e) =>
                setVendorField(
                  "vendorInfo.contactPerson.jobTitle",
                  e.target.value
                )
              }
            />
          </FormField>
        </div>
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="contactEmail" label="Contact Email *" />
            <FormInput
              id="contactEmail"
              type="email"
              name="contactEmail"
              placeholder="Enter contact email"
              value={getContactField("email")}
              onChange={(e) =>
                setVendorField("vendorInfo.contactPerson.email", e.target.value)
              }
              required
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="contactPhone" label="Contact Phone" />
            <FormInput
              id="contactPhone"
              type="tel"
              name="contactPhone"
              placeholder="Enter contact phone"
              value={getContactField("phone")}
              onChange={(e) =>
                setVendorField("vendorInfo.contactPerson.phone", e.target.value)
              }
            />
          </FormField>
        </div>
      </FormSection>
    </>
  );
};
