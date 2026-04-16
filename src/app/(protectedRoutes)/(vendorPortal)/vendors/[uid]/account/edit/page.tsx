"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import React, { useState, use } from "react";
import { Loading } from "@components/Loading";
import { AccordionContainer } from "@components/Accordion";
import { PageHeader } from "@components/PageElements/Header";
import { AccordionItem } from "@components/Accordion/interface";
import { FormSection } from "@components/FormLayout/formSection";
import { useUpdateVendor, useGetVendor } from "@users/vendors/hooks";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
  Form,
} from "@components/FormElements";

interface EditPageProps {
  params: Promise<{ uid: string }>;
}

export default function VendorProfileEditPage({ params }: EditPageProps) {
  const { uid } = use(params);
  const router = useRouter();
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { vendor, isLoading } = useGetVendor(cuid, uid);
  const updateMutation = useUpdateVendor(cuid, uid);
  const [activeSection, setActiveSection] = useState("company");

  const vendorInfo = vendor?.vendorInfo;

  const [formData, setFormData] = useState<Record<string, any>>({});
  const [initialized, setInitialized] = useState(false);

  if (vendor && !initialized) {
    setFormData({
      companyName: vendorInfo?.companyName || "",
      businessType: vendorInfo?.businessType || "",
      yearsInBusiness: vendorInfo?.yearsInBusiness || "",
      registrationNumber: vendorInfo?.registrationNumber || "",
      taxId: vendorInfo?.taxId || "",
      contactPerson: {
        name: vendorInfo?.contactPerson?.name || "",
        jobTitle: vendorInfo?.contactPerson?.jobTitle || "",
        email: vendorInfo?.contactPerson?.email || "",
        phone: vendorInfo?.contactPerson?.phone || "",
      },
      insuranceInfo: {
        provider: vendorInfo?.insuranceInfo?.provider || "",
        policyNumber: vendorInfo?.insuranceInfo?.policyNumber || "",
        coverageAmount: vendorInfo?.insuranceInfo?.coverageAmount || "",
      },
      serviceAreas: {
        baseLocation: vendorInfo?.serviceAreas?.baseLocation || "",
        maxDistance: vendorInfo?.serviceAreas?.maxDistance || 25,
      },
    });
    setInitialized(true);
  }

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (section: string, field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleBack = () => {
    router.back();
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    updateMutation.mutate(formData, {
      onSuccess: () => {
        router.push(`/vendors/${uid}/account`);
      },
    });
  };

  if (isLoading || !initialized) {
    return <Loading description="Loading business profile..." size="regular" />;
  }

  const accordionItems: AccordionItem[] = [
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
                  value={formData.companyName}
                  onChange={(e) => handleChange("companyName", e.target.value)}
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="businessType" label="Business Type" />
                <FormInput
                  id="businessType"
                  name="businessType"
                  type="text"
                  value={formData.businessType}
                  onChange={(e) => handleChange("businessType", e.target.value)}
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="yearsInBusiness" label="Years in Business" />
                <FormInput
                  id="yearsInBusiness"
                  name="yearsInBusiness"
                  type="number"
                  value={String(formData.yearsInBusiness)}
                  onChange={(e) =>
                    handleChange("yearsInBusiness", Number(e.target.value) || 0)
                  }
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="registrationNumber" label="Registration #" />
                <FormInput
                  id="registrationNumber"
                  name="registrationNumber"
                  type="text"
                  value={formData.registrationNumber}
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
                  value={formData.taxId}
                  onChange={(e) => handleChange("taxId", e.target.value)}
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
                  value={formData.contactPerson?.name || ""}
                  onChange={(e) =>
                    handleNestedChange("contactPerson", "name", e.target.value)
                  }
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="contactJobTitle" label="Job Title" />
                <FormInput
                  id="contactJobTitle"
                  name="contactJobTitle"
                  type="text"
                  value={formData.contactPerson?.jobTitle || ""}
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
                  value={formData.contactPerson?.email || ""}
                  onChange={(e) =>
                    handleNestedChange("contactPerson", "email", e.target.value)
                  }
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="contactPhone" label="Phone" />
                <FormInput
                  id="contactPhone"
                  name="contactPhone"
                  type="tel"
                  value={formData.contactPerson?.phone || ""}
                  onChange={(e) =>
                    handleNestedChange("contactPerson", "phone", e.target.value)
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
                  value={formData.insuranceInfo?.provider || ""}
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
                  value={formData.insuranceInfo?.policyNumber || ""}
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
                  value={String(formData.insuranceInfo?.coverageAmount || "")}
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
                  value={formData.serviceAreas?.baseLocation || ""}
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
                  value={String(formData.serviceAreas?.maxDistance || "")}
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
  ];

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
              disabled={updateMutation.isPending}
            />
          </div>
        }
      />

      <div className="resource-form">
        <Form
          id="vendor-profile-form"
          onSubmit={handleSave}
          disabled={updateMutation.isPending}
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
              label={updateMutation.isPending ? "Saving..." : "Save Changes"}
              className="btn btn-primary btn-grow"
              disabled={updateMutation.isPending}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
