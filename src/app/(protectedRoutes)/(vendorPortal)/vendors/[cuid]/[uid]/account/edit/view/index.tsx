import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { PageHeader } from "@components/PageElements";
import { toDateInputString } from "@utils/dateFormatter";
import { AccordionContainer } from "@components/Accordion";
import { AccordionItem } from "@components/Accordion/interface";
import {
  GooglePlacesAutocomplete,
  getComponentValue,
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  Select,
  Button,
  Form,
} from "@components/FormElements";

interface VendorAccountEditViewProps {
  uid: string;
  isLoading: boolean;
  initialized: boolean;
  formData: Record<string, unknown>;
  fieldErrors: Record<string, string>;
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
  fieldErrors,
  activeSection,
  setActiveSection,
  isSaving,
  handleChange,
  handleNestedChange,
  handleBack,
  handleSave,
}: VendorAccountEditViewProps) {
  const t = useTranslations("vendorPortal.account");

  const address = formData.address as NestedRecord | undefined;
  const contact = formData.contactPerson as NestedRecord | undefined;
  const servicesOffered = formData.servicesOffered as NestedRecord | undefined;
  const insuranceExpiry = (formData.insuranceInfo as NestedRecord | undefined)
    ?.expirationDate as string | undefined;

  const companyHasError = !!(
    fieldErrors.companyName || fieldErrors.businessType
  );
  const addressHasError = !!(
    fieldErrors["address.fullAddress"] ||
    fieldErrors["address.city"] ||
    fieldErrors["address.state"]
  );
  const contactHasError = !!(
    fieldErrors["contactPerson.name"] ||
    fieldErrors["contactPerson.email"] ||
    fieldErrors["contactPerson.phone"]
  );

  const companyComplete =
    !!(formData.companyName && formData.businessType) && !companyHasError;
  const addressComplete = !!address?.fullAddress && !addressHasError;
  const contactComplete =
    !!(contact?.name && contact?.email && contact?.phone) && !contactHasError;
  const insuranceComplete = true; // fully optional
  const servicesComplete = !!(
    servicesOffered && Object.values(servicesOffered).some(Boolean)
  );
  const servicesHasError = !servicesComplete;

  const accordionItems: AccordionItem[] = useMemo(
    () => [
      {
        id: "company",
        label: t("companyInfo"),
        subtitle: t("companyInfoDesc"),
        icon: <Icon name="bx-building" />,
        isCompleted: companyComplete,
        hasError: companyHasError,
        content: (
          <div className="resource-form">
            <div className="form-fields">
              <FormField
                error={{
                  msg: fieldErrors.companyName || "",
                  touched: !!fieldErrors.companyName,
                }}
              >
                <FormLabel htmlFor="companyName" label={t("companyName")} />
                <FormInput
                  id="companyName"
                  name="companyName"
                  type="text"
                  value={formData.companyName as string}
                  onChange={(e) => handleChange("companyName", e.target.value)}
                  hasError={!!fieldErrors.companyName}
                />
              </FormField>
              <FormField
                error={{
                  msg: fieldErrors.businessType || "",
                  touched: !!fieldErrors.businessType,
                }}
              >
                <FormLabel htmlFor="businessType" label={t("businessType")} />
                <Select
                  id="businessType"
                  name="businessType"
                  value={(formData.businessType as string) || ""}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    handleChange("businessType", e.target.value)
                  }
                  options={[
                    {
                      value: "general_contractor",
                      label: "General Contractor",
                    },
                    { value: "plumbing", label: "Plumbing" },
                    { value: "electrical", label: "Electrical" },
                    { value: "hvac", label: "HVAC" },
                    { value: "landscaping", label: "Landscaping" },
                    { value: "cleaning_services", label: "Cleaning Services" },
                    { value: "security_services", label: "Security Services" },
                    {
                      value: "professional_services",
                      label: "Professional Services",
                    },
                    {
                      value: "maintenance_services",
                      label: "Maintenance Services",
                    },
                    {
                      value: "specialty_contractor",
                      label: "Specialty Contractor",
                    },
                    {
                      value: "property_management",
                      label: "Property Management",
                    },
                    { value: "other", label: "Other" },
                  ]}
                  placeholder="Select business type"
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel
                  htmlFor="yearsInBusiness"
                  label={t("yearsInBusiness")}
                />
                <FormInput
                  id="yearsInBusiness"
                  name="yearsInBusiness"
                  type="number"
                  value={(formData.yearsInBusiness as number) || ""}
                  onChange={(e) =>
                    handleChange("yearsInBusiness", Number(e.target.value) || 0)
                  }
                />
              </FormField>
              <FormField>
                <FormLabel
                  htmlFor="registrationNumber"
                  label={t("registrationNumber")}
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
          </div>
        ),
      },
      {
        id: "address",
        label: t("businessAddress"),
        subtitle: t("businessAddressDesc"),
        icon: <Icon name="bx-map-pin" />,
        isCompleted: addressComplete,
        hasError: addressHasError,
        content: (
          <div className="resource-form">
            <div className="form-fields">
              <FormField
                error={{
                  msg: fieldErrors["address.fullAddress"] || "",
                  touched: !!fieldErrors["address.fullAddress"],
                }}
              >
                <FormLabel
                  htmlFor="fullAddress"
                  label="Street Address"
                  required
                />
                <GooglePlacesAutocomplete
                  id="fullAddress"
                  name="address.fullAddress"
                  placeholder="Enter street address"
                  value={
                    ((formData.address as NestedRecord)
                      ?.fullAddress as string) || ""
                  }
                  onChange={(e) =>
                    handleNestedChange(
                      "address",
                      "fullAddress",
                      (e.target as HTMLInputElement).value
                    )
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
                      state: getComponentValue(
                        c,
                        "administrative_area_level_1"
                      ),
                      postCode:
                        getComponentValue(c, "postal_code")?.toString() ?? "",
                      country: getComponentValue(c, "country"),
                    });
                  }}
                  hasError={!!fieldErrors["address.fullAddress"]}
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
                    ((formData.address as NestedRecord)?.postCode as string) ||
                    ""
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
                    ((formData.address as NestedRecord)?.country as string) ||
                    ""
                  }
                />
              </FormField>
            </div>
          </div>
        ),
      },
      {
        id: "contact",
        label: t("contactPerson"),
        subtitle: t("contactPersonDesc"),
        icon: <Icon name="bx-user" />,
        isCompleted: contactComplete,
        hasError: contactHasError,
        content: (
          <div className="resource-form">
            <div className="form-fields">
              <FormField
                error={{
                  msg: fieldErrors["contactPerson.name"] || "",
                  touched: !!fieldErrors["contactPerson.name"],
                }}
              >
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
                    handleNestedChange("contactPerson", "name", e.target.value)
                  }
                  hasError={!!fieldErrors["contactPerson.name"]}
                />
              </FormField>
              <FormField
                error={{
                  msg: fieldErrors["contactPerson.jobTitle"] || "",
                  touched: !!fieldErrors["contactPerson.jobTitle"],
                }}
              >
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
                  hasError={!!fieldErrors["contactPerson.jobTitle"]}
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField
                error={{
                  msg: fieldErrors["contactPerson.email"] || "",
                  touched: !!fieldErrors["contactPerson.email"],
                }}
              >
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
                    handleNestedChange("contactPerson", "email", e.target.value)
                  }
                  hasError={!!fieldErrors["contactPerson.email"]}
                />
              </FormField>
              <FormField
                error={{
                  msg: fieldErrors["contactPerson.phone"] || "",
                  touched: !!fieldErrors["contactPerson.phone"],
                }}
              >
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
                    handleNestedChange("contactPerson", "phone", e.target.value)
                  }
                  hasError={!!fieldErrors["contactPerson.phone"]}
                />
              </FormField>
            </div>
          </div>
        ),
      },
      {
        id: "insurance",
        label: t("insurance"),
        subtitle: t("insuranceDesc"),
        icon: <Icon name="bx-shield" />,
        isCompleted: insuranceComplete,
        content: (
          <div className="resource-form">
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
                <FormLabel htmlFor="policyNumber" label={t("policyNumber")} />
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
                  value={
                    (formData.insuranceInfo as NestedRecord)?.coverageAmount !=
                    null
                      ? String(
                          (formData.insuranceInfo as NestedRecord)
                            .coverageAmount
                        )
                      : ""
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    handleNestedChange(
                      "insuranceInfo",
                      "coverageAmount",
                      v === "" ? undefined : Number(v)
                    );
                  }}
                />
              </FormField>
              <FormField>
                <FormLabel
                  htmlFor="insuranceExpirationDate"
                  label={t("expirationDate")}
                />
                <DatePicker
                  id="insuranceExpirationDate"
                  name="insuranceExpirationDate"
                  value={
                    insuranceExpiry
                      ? toDateInputString(insuranceExpiry, { utc: true })
                      : ""
                  }
                  onChange={(ymd) =>
                    handleNestedChange(
                      "insuranceInfo",
                      "expirationDate",
                      ymd ? `${ymd}T00:00:00.000Z` : null
                    )
                  }
                />
              </FormField>
            </div>
          </div>
        ),
      },
      {
        id: "services",
        label: t("servicesOffered"),
        subtitle: t("servicesOfferedDesc"),
        icon: <Icon name="bx-wrench" />,
        isCompleted: servicesComplete,
        hasError: servicesHasError,
        content: (
          <div className="resource-form">
            <div className="form-fields">
              {[
                {
                  key: "plumbing",
                  label: "Plumbing",
                  icon: "bx-water",
                  color: "#3b82f6",
                },
                {
                  key: "electrical",
                  label: "Electrical",
                  icon: "bx-plug",
                  color: "#f59e0b",
                },
                {
                  key: "hvac",
                  label: "HVAC",
                  icon: "bx-wind",
                  color: "#06b6d4",
                },
                {
                  key: "cleaning",
                  label: "Cleaning",
                  icon: "bx-brush",
                  color: "#8b5cf6",
                },
                {
                  key: "landscaping",
                  label: "Landscaping",
                  icon: "bx-leaf",
                  color: "#22c55e",
                },
                {
                  key: "painting",
                  label: "Painting",
                  icon: "bx-paint",
                  color: "#ec4899",
                },
                {
                  key: "carpentry",
                  label: "Carpentry",
                  icon: "bx-cabinet",
                  color: "#92400e",
                },
                {
                  key: "roofing",
                  label: "Roofing",
                  icon: "bxs-home",
                  color: "#64748b",
                },
                {
                  key: "security",
                  label: "Security",
                  icon: "bx-shield-alt-2",
                  color: "#ef4444",
                },
                {
                  key: "pestControl",
                  label: "Pest Control",
                  icon: "bx-bug",
                  color: "#84cc16",
                },
                {
                  key: "applianceRepair",
                  label: "Appliance Repair",
                  icon: "bx-devices",
                  color: "#6366f1",
                },
                {
                  key: "maintenance",
                  label: "General Maintenance",
                  icon: "bx-cog",
                  color: "#f97316",
                },
                {
                  key: "other",
                  label: "Other",
                  icon: "bx-dots-horizontal-rounded",
                  color: "#94a3b8",
                },
              ].map(({ key, label, icon, color }) => (
                <Checkbox
                  key={key}
                  id={key}
                  name={key}
                  label={
                    <>
                      <i
                        className={`bx ${icon}`}
                        style={{ color }}
                        aria-hidden="true"
                      />{" "}
                      {label}
                    </>
                  }
                  checked={!!(formData.servicesOffered as NestedRecord)?.[key]}
                  onChange={(e) =>
                    handleNestedChange("servicesOffered", key, e.target.checked)
                  }
                />
              ))}
            </div>
            {fieldErrors.servicesOffered && (
              <div className="form-field">
                <small className="form-field-error">
                  <i>{fieldErrors.servicesOffered}</i>
                </small>
              </div>
            )}
            <div className="form-fields">
              <FormField>
                <FormLabel
                  htmlFor="maxDistance"
                  label="Max Service Distance (km)"
                />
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
          </div>
        ),
      },
    ],
    [
      formData,
      fieldErrors,
      handleChange,
      handleNestedChange,
      companyComplete,
      companyHasError,
      addressComplete,
      addressHasError,
      contactComplete,
      contactHasError,
      insuranceComplete,
      servicesComplete,
      servicesHasError,
      t,
    ]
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
              icon={<Icon name="bx-arrow-back" />}
              onClick={handleBack}
            />
            <Button
              type="submit"
              form="vendor-profile-form"
              label="Save Changes"
              onClick={handleSave}
              className="btn-primary"
              icon={<Icon name="bx-save" />}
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
