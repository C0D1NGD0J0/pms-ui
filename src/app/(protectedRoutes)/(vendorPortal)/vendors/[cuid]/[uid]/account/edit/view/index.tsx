import React, { useMemo } from "react";
import { Loading } from "@components/Loading";
import { AccordionContainer } from "@components/Accordion";
import { PageHeader } from "@components/PageElements/Header";
import { AccordionItem } from "@components/Accordion/interface";
import { FormSection } from "@components/FormLayout/formSection";
import {
  GooglePlacesAutocomplete,
  getComponentValue,
  FormField,
  FormInput,
  FormLabel,
  Button,
  Form,
} from "@components/FormElements";

interface VendorAccountEditViewProps {
  uid: string;
  isLoading: boolean;
  initialized: boolean;
  formData: Record<string, unknown>;
  activeSection: string;
  setActiveSection: (section: string) => void;
  isSaving: boolean;
  handleChange: (field: string, value: unknown) => void;
  handleNestedChange: (section: string, field: string, value: unknown) => void;
  handleBack: () => void;
  handleSave: (e?: React.FormEvent) => void;
}

type NestedRecord = Record<string, unknown>;

export function VendorAccountEditView({
  isLoading,
  initialized,
  formData,
  activeSection,
  setActiveSection,
  isSaving,
  handleChange,
  handleNestedChange,
  handleBack,
  handleSave,
}: VendorAccountEditViewProps) {
  const accordionItems: AccordionItem[] = useMemo(
    () => [
      {
        id: "company",
        label: "Company Information",
        subtitle: "Business name, type, and registration details",
        icon: <i className="bx bx-building" />,
        content: (
          <div className="resource-form">
            <FormSection
              title="Business Details"
              description="Your company identity and registration"
            >
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="companyName" label="Company Name" />
                  <FormInput
                    id="companyName"
                    name="companyName"
                    type="text"
                    value={formData.companyName as string}
                    onChange={(e) =>
                      handleChange("companyName", e.target.value)
                    }
                  />
                </FormField>
                <FormField>
                  <FormLabel htmlFor="businessType" label="Business Type" />
                  <FormInput
                    id="businessType"
                    name="businessType"
                    type="text"
                    value={formData.businessType as string}
                    onChange={(e) =>
                      handleChange("businessType", e.target.value)
                    }
                  />
                </FormField>
              </div>
              <div className="form-fields">
                <FormField>
                  <FormLabel
                    htmlFor="yearsInBusiness"
                    label="Years in Business"
                  />
                  <FormInput
                    id="yearsInBusiness"
                    name="yearsInBusiness"
                    type="number"
                    value={String(formData.yearsInBusiness)}
                    onChange={(e) =>
                      handleChange(
                        "yearsInBusiness",
                        Number(e.target.value) || 0
                      )
                    }
                  />
                </FormField>
                <FormField>
                  <FormLabel
                    htmlFor="registrationNumber"
                    label="Registration #"
                  />
                  <FormInput
                    id="registrationNumber"
                    name="registrationNumber"
                    type="text"
                    value={formData.registrationNumber as string}
                    onChange={(e) =>
                      handleChange("registrationNumber", e.target.value)
                    }
                  />
                </FormField>
              </div>
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="taxId" label="Tax ID" />
                  <FormInput
                    id="taxId"
                    name="taxId"
                    type="text"
                    value={formData.taxId as string}
                    onChange={(e) => handleChange("taxId", e.target.value)}
                  />
                </FormField>
              </div>
            </FormSection>
          </div>
        ),
      },
      {
        id: "address",
        label: "Business Address",
        subtitle: "Physical location of your business",
        icon: <i className="bx bx-map-pin" />,
        content: (
          <div className="resource-form">
            <FormSection
              title="Address Details"
              description="Your business's physical address"
            >
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="fullAddress" label="Street Address" required />
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "#6c757d",
                      marginBottom: "0.25rem",
                    }}
                  >
                    Please select an address from the dropdown after typing
                  </div>
                  <GooglePlacesAutocomplete
                    id="fullAddress"
                    name="address.fullAddress"
                    placeholder="Enter street address"
                    value={
                      ((formData.address as NestedRecord)?.fullAddress as string) || ""
                    }
                    onChange={(e) =>
                      handleNestedChange("address", "fullAddress", (e.target as HTMLInputElement).value)
                    }
                    onPlaceSelected={(place) => {
                      if (!place || !place.address_components) return;
                      const c = place.address_components;
                      handleChange("address", {
                        ...(formData.address as NestedRecord),
                        fullAddress: place.formatted_address,
                        street: getComponentValue(c, "route"),
                        streetNumber: c[0]?.long_name?.toString() ?? "",
                        city:
                          getComponentValue(c, "locality") ||
                          getComponentValue(c, "postal_town"),
                        state: getComponentValue(c, "administrative_area_level_1"),
                        postCode: getComponentValue(c, "postal_code")?.toString() ?? "",
                        country: getComponentValue(c, "country"),
                      });
                    }}
                  />
                </FormField>
              </div>
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="street" label="Street" />
                  <FormInput
                    id="street"
                    name="street"
                    type="text"
                    readOnly
                    value={
                      ((formData.address as NestedRecord)?.street as string) || ""
                    }
                  />
                </FormField>
                <FormField>
                  <FormLabel htmlFor="city" label="City" />
                  <FormInput
                    id="city"
                    name="city"
                    type="text"
                    readOnly
                    value={
                      ((formData.address as NestedRecord)?.city as string) || ""
                    }
                  />
                </FormField>
              </div>
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="state" label="Province / State" />
                  <FormInput
                    id="state"
                    name="state"
                    type="text"
                    readOnly
                    value={
                      ((formData.address as NestedRecord)?.state as string) || ""
                    }
                  />
                </FormField>
                <FormField>
                  <FormLabel htmlFor="postCode" label="Postal Code" />
                  <FormInput
                    id="postCode"
                    name="postCode"
                    type="text"
                    readOnly
                    value={
                      ((formData.address as NestedRecord)?.postCode as string) || ""
                    }
                  />
                </FormField>
              </div>
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="country" label="Country" />
                  <FormInput
                    id="country"
                    name="country"
                    type="text"
                    readOnly
                    value={
                      ((formData.address as NestedRecord)?.country as string) || ""
                    }
                  />
                </FormField>
              </div>
            </FormSection>
          </div>
        ),
      },
      {
        id: "contact",
        label: "Contact Person",
        subtitle: "Primary point of contact for your business",
        icon: <i className="bx bx-user" />,
        content: (
          <div className="resource-form">
            <FormSection
              title="Contact Details"
              description="Who property managers should reach out to"
            >
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="contactName" label="Name" />
                  <FormInput
                    id="contactName"
                    name="contactName"
                    type="text"
                    value={
                      ((formData.contactPerson as NestedRecord)
                        ?.name as string) || ""
                    }
                    onChange={(e) =>
                      handleNestedChange(
                        "contactPerson",
                        "name",
                        e.target.value
                      )
                    }
                  />
                </FormField>
                <FormField>
                  <FormLabel htmlFor="contactJobTitle" label="Job Title" />
                  <FormInput
                    id="contactJobTitle"
                    name="contactJobTitle"
                    type="text"
                    value={
                      ((formData.contactPerson as NestedRecord)
                        ?.jobTitle as string) || ""
                    }
                    onChange={(e) =>
                      handleNestedChange(
                        "contactPerson",
                        "jobTitle",
                        e.target.value
                      )
                    }
                  />
                </FormField>
              </div>
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="contactEmail" label="Email" />
                  <FormInput
                    id="contactEmail"
                    name="contactEmail"
                    type="email"
                    value={
                      ((formData.contactPerson as NestedRecord)
                        ?.email as string) || ""
                    }
                    onChange={(e) =>
                      handleNestedChange(
                        "contactPerson",
                        "email",
                        e.target.value
                      )
                    }
                  />
                </FormField>
                <FormField>
                  <FormLabel htmlFor="contactPhone" label="Phone" />
                  <FormInput
                    id="contactPhone"
                    name="contactPhone"
                    type="tel"
                    value={
                      ((formData.contactPerson as NestedRecord)
                        ?.phone as string) || ""
                    }
                    onChange={(e) =>
                      handleNestedChange(
                        "contactPerson",
                        "phone",
                        e.target.value
                      )
                    }
                  />
                </FormField>
              </div>
            </FormSection>
          </div>
        ),
      },
      {
        id: "insurance",
        label: "Insurance",
        subtitle: "Insurance coverage and policy information",
        icon: <i className="bx bx-shield" />,
        content: (
          <div className="resource-form">
            <FormSection
              title="Insurance Details"
              description="Your business insurance information"
            >
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="insuranceProvider" label="Provider" />
                  <FormInput
                    id="insuranceProvider"
                    name="insuranceProvider"
                    type="text"
                    value={
                      ((formData.insuranceInfo as NestedRecord)
                        ?.provider as string) || ""
                    }
                    onChange={(e) =>
                      handleNestedChange(
                        "insuranceInfo",
                        "provider",
                        e.target.value
                      )
                    }
                  />
                </FormField>
                <FormField>
                  <FormLabel htmlFor="policyNumber" label="Policy #" />
                  <FormInput
                    id="policyNumber"
                    name="policyNumber"
                    type="text"
                    value={
                      ((formData.insuranceInfo as NestedRecord)
                        ?.policyNumber as string) || ""
                    }
                    onChange={(e) =>
                      handleNestedChange(
                        "insuranceInfo",
                        "policyNumber",
                        e.target.value
                      )
                    }
                  />
                </FormField>
              </div>
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="coverageAmount" label="Coverage Amount" />
                  <FormInput
                    id="coverageAmount"
                    name="coverageAmount"
                    type="number"
                    value={String(
                      (formData.insuranceInfo as NestedRecord)
                        ?.coverageAmount || ""
                    )}
                    onChange={(e) =>
                      handleNestedChange(
                        "insuranceInfo",
                        "coverageAmount",
                        Number(e.target.value) || 0
                      )
                    }
                  />
                </FormField>
              </div>
            </FormSection>
          </div>
        ),
      },
      {
        id: "service-area",
        label: "Service Area",
        subtitle: "Where your business operates",
        icon: <i className="bx bx-map" />,
        content: (
          <div className="resource-form">
            <FormSection
              title="Coverage Area"
              description="Your service radius and base location"
            >
              <div className="form-fields">
                <FormField>
                  <FormLabel htmlFor="baseLocation" label="Base Location" />
                  <FormInput
                    id="baseLocation"
                    name="baseLocation"
                    type="text"
                    value={
                      ((formData.serviceAreas as NestedRecord)
                        ?.baseLocation as string) || ""
                    }
                    onChange={(e) =>
                      handleNestedChange(
                        "serviceAreas",
                        "baseLocation",
                        e.target.value
                      )
                    }
                  />
                </FormField>
                <FormField>
                  <FormLabel htmlFor="maxDistance" label="Max Distance (km)" />
                  <FormInput
                    id="maxDistance"
                    name="maxDistance"
                    type="number"
                    value={String(
                      (formData.serviceAreas as NestedRecord)?.maxDistance || ""
                    )}
                    onChange={(e) =>
                      handleNestedChange(
                        "serviceAreas",
                        "maxDistance",
                        Number(e.target.value) || 0
                      )
                    }
                  />
                </FormField>
              </div>
            </FormSection>
          </div>
        ),
      },
    ],
    [formData, handleChange, handleNestedChange]
  );

  if (isLoading || !initialized) {
    return <Loading description="Loading business profile..." size="regular" />;
  }

  return (
    <div className="page profile-edit">
      <PageHeader
        title="Edit Business Profile"
        withBreadcrumb={false}
        headerBtn={
          <div className="flex-row">
            <Button
              className="btn btn-default"
              label="Back"
              icon={<i className="bx bx-arrow-back" />}
              onClick={handleBack}
            />
            <Button
              type="submit"
              form="vendor-profile-form"
              label="Save Changes"
              onClick={handleSave}
              className="btn-primary"
              icon={<i className="bx bx-save" />}
              disabled={isSaving}
            />
          </div>
        }
      />

      <div className="resource-form">
        <Form
          id="vendor-profile-form"
          onSubmit={handleSave}
          disabled={isSaving}
        >
          <AccordionContainer
            items={accordionItems}
            defaultActiveId={activeSection}
            onChange={setActiveSection}
            showSidebar={true}
            ariaLabel="Business profile settings"
          />
          <div className="form-actions">
            <Button
              className="btn btn-default btn-grow"
              label="Cancel"
              onClick={handleBack}
            />
            <Button
              type="submit"
              label={isSaving ? "Saving..." : "Save Changes"}
              className="btn btn-primary btn-grow"
              disabled={isSaving}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
