"use client";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useViewTransitionRouter } from "@hooks/index";
import { Loading } from "@components/Loading";
import { userService } from "@services/users";
import { useQuery } from "@tanstack/react-query";
import { FormSection } from "@components/FormLayout";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { PanelsWrapper, Panel } from "@components/Panel";
import { ForbiddenPage } from "@components/ForbiddenPage";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useGetEmployeeInfo } from "@users/staff/hooks/employeeHooks";
import { EmployeeDetailsTab } from "@users/add-users/components/tabs";
import { AccordionContainer, AccordionItem } from "@components/Accordion";
import { useUserProfileEditForm } from "@app/(protectedRoutes)/users/shared-hooks";
import type { ManagerOption } from "@users/add-users/components/tabs/EmployeeDetailsTab";
import {
  GooglePlacesAutocomplete,
  getComponentValue,
  FormField,
  FormInput,
  FormLabel,
  FormRadio,
  Checkbox,
  Select,
} from "@components/FormElements";

import { useVendorEditForm } from "../hooks";

function EmployeeEditContent({ cuid, uid }: { cuid: string; uid: string }) {
  const router = useViewTransitionRouter();
  const { isAdmin, isSuperAdmin } = useUnifiedPermissions();

  const { employee, isLoading, isError } = useGetEmployeeInfo(cuid, uid, true);

  // Derive the employee's current primary role from their roles array.
  const employeeCurrentRole = useMemo(() => {
    const roles: string[] = (employee?.profile as any)?.roles ?? [];
    const priority = ["admin", "manager", "staff"];
    return priority.find((r) => roles.includes(r)) ?? roles[0] ?? "staff";
  }, [employee]);

  // Fetch all managers + admins so the supervisor dropdown includes every
  // possible supervisor, not just those assigned to properties.
  const { data: managersData } = useQuery({
    queryKey: ["all-supervisors", cuid],
    queryFn: () =>
      userService.getFilteredUsers(cuid, {
        filter: { role: ["manager", "admin"] },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

  const managers: ManagerOption[] = useMemo(() => {
    const items: any[] = managersData?.items ?? [];
    const employeeUid = employee?.profile?.uid;
    return items
      .filter((m) => m.uid !== employeeUid)
      .map((m) => {
        const name = m.displayName || m.fullName || m.email;
        return { value: m.uid, label: name };
      });
  }, [managersData, employee?.profile]);

  const {
    form,
    currentRole,
    pendingRole,
    setPendingRole,
    isSubmitting,
    handleSubmit,
  } = useUserProfileEditForm({
    cuid,
    uid,
    userType: "employee",
    userData: employee,
    currentRole: employeeCurrentRole,
    canEditSensitiveFields: isSuperAdmin,
    onSuccess: () => router.push(`/users/${cuid}/staff/${uid}`),
  });

  // Gate AFTER all hooks — Rules of Hooks requires hooks to be called unconditionally.
  if (!isAdmin) return <ForbiddenPage />;

  if (isLoading) return <Loading description="Loading employee data..." />;

  if (isError) {
    return (
      <div className="page-container">
        <div className="page">
          <p>Error loading employee data. Please try again.</p>
          <Button
            label="Go Back"
            onClick={() => router.back()}
            className="btn btn-outline"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page">
        <PageHeader
          title="Edit Employee"
          headerBtn={
            <Button
              label="Back"
              className="btn btn-outline"
              onClick={() => router.back()}
              icon={<Icon name="bx-arrow-back" />}
            />
          }
        />

        <Form onSubmit={(e) => e.preventDefault()} className="resource-form">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <div className="panel-content">
                <FormSection
                  title="Personal Information"
                  description="Edit basic personal details"
                >
                  <div className="form-fields">
                    <FormField
                      error={{
                        msg:
                          (form.errors["personalInfo.firstName"] as string) ||
                          "",
                        touched: form.isTouched("personalInfo.firstName"),
                      }}
                    >
                      <FormLabel htmlFor="firstName" label="First Name *" />
                      <FormInput
                        id="firstName"
                        type="text"
                        name="firstName"
                        placeholder="Enter first name"
                        value={form.values.personalInfo.firstName}
                        onChange={(e) =>
                          form.setFieldValue(
                            "personalInfo.firstName",
                            e.target.value
                          )
                        }
                        hasError={!!form.errors["personalInfo.firstName"]}
                        required
                      />
                    </FormField>
                    <FormField
                      error={{
                        msg:
                          (form.errors["personalInfo.lastName"] as string) ||
                          "",
                        touched: form.isTouched("personalInfo.lastName"),
                      }}
                    >
                      <FormLabel htmlFor="lastName" label="Last Name *" />
                      <FormInput
                        id="lastName"
                        type="text"
                        name="lastName"
                        placeholder="Enter last name"
                        value={form.values.personalInfo.lastName}
                        onChange={(e) =>
                          form.setFieldValue(
                            "personalInfo.lastName",
                            e.target.value
                          )
                        }
                        hasError={!!form.errors["personalInfo.lastName"]}
                        required
                      />
                    </FormField>
                  </div>
                  <div className="form-fields">
                    <FormField>
                      <FormLabel
                        htmlFor="email"
                        label="Email Address (read-only)"
                      />
                      {/* Email changes require account-level verification and are
                          intentionally excluded from this form for all roles. */}
                      <FormInput
                        id="email"
                        type="email"
                        name="email"
                        value={form.values.personalInfo.email}
                        disabled
                      />
                    </FormField>
                    <FormField
                      error={{
                        msg:
                          (form.errors["personalInfo.phoneNumber"] as string) ||
                          "",
                        touched: form.isTouched("personalInfo.phoneNumber"),
                      }}
                    >
                      <FormLabel htmlFor="phoneNumber" label="Phone Number" />
                      <FormInput
                        id="phoneNumber"
                        type="tel"
                        name="phoneNumber"
                        placeholder="Enter phone number"
                        value={form.values.personalInfo.phoneNumber || ""}
                        onChange={(e) =>
                          form.setFieldValue(
                            "personalInfo.phoneNumber",
                            e.target.value
                          )
                        }
                        hasError={!!form.errors["personalInfo.phoneNumber"]}
                      />
                    </FormField>
                  </div>
                </FormSection>

                <EmployeeDetailsTab
                  form={form}
                  collapsableSections={false}
                  managers={managers}
                  allowRoleChange={isSuperAdmin}
                  allowAdminRole={isSuperAdmin}
                  allowSensitiveFields={isSuperAdmin}
                  currentRole={currentRole}
                  pendingRole={pendingRole ?? undefined}
                  onRoleChange={setPendingRole}
                />

                <div
                  className="form-actions"
                  style={{
                    display: "flex",
                    gap: "1rem",
                    justifyContent: "flex-end",
                    marginTop: "2rem",
                    paddingTop: "1rem",
                    borderTop: "1px solid var(--border-color)",
                  }}
                >
                  <Button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => router.back()}
                    disabled={isSubmitting}
                    label="Cancel"
                  />
                  <Button
                    type="button"
                    className="btn btn-primary"
                    loading={isSubmitting}
                    loadingText="Updating..."
                    label="Save Changes"
                    onClick={handleSubmit}
                  />
                </div>
              </div>
            </Panel>
          </PanelsWrapper>
        </Form>
      </div>
    </div>
  );
}

function VendorEditContent({ cuid, uid }: { cuid: string; uid: string }) {
  const router = useViewTransitionRouter();
  const { isAdmin: canEditVendor } = useUnifiedPermissions();
  const {
    form,
    isLoading,
    isError,
    isSubmitting,
    handleSubmit,
    hasFieldErrors,
    SERVICE_OPTIONS,
    BUSINESS_TYPE_OPTIONS,
    MAX_DISTANCE_OPTIONS,
  } = useVendorEditForm({ cuid, uid });

  const accordionItems: AccordionItem[] = useMemo(
    () => [
      {
        id: "personal",
        label: "Personal Information",
        subtitle: "Primary contact person details",
        icon: <Icon name="bx-user" />,
        hasError: hasFieldErrors([
          "personalInfo.firstName",
          "personalInfo.lastName",
          "personalInfo.email",
        ]),
        isCompleted: !!(
          form.values.personalInfo.firstName &&
          form.values.personalInfo.lastName &&
          form.values.personalInfo.email
        ),
        content: (
          <FormSection
            title="Personal Information"
            description="Edit basic personal details"
          >
            <div className="form-fields">
              <FormField
                error={{
                  msg: (form.errors["personalInfo.firstName"] as string) || "",
                  touched: form.isTouched("personalInfo.firstName"),
                }}
              >
                <FormLabel htmlFor="firstName" label="First Name *" />
                <FormInput
                  id="firstName"
                  type="text"
                  name="firstName"
                  placeholder="Enter first name"
                  value={form.values.personalInfo.firstName}
                  onChange={(e) =>
                    form.setFieldValue("personalInfo.firstName", e.target.value)
                  }
                  hasError={!!form.errors["personalInfo.firstName"]}
                  required
                />
              </FormField>
              <FormField
                error={{
                  msg: (form.errors["personalInfo.lastName"] as string) || "",
                  touched: form.isTouched("personalInfo.lastName"),
                }}
              >
                <FormLabel htmlFor="lastName" label="Last Name *" />
                <FormInput
                  id="lastName"
                  type="text"
                  name="lastName"
                  placeholder="Enter last name"
                  value={form.values.personalInfo.lastName}
                  onChange={(e) =>
                    form.setFieldValue("personalInfo.lastName", e.target.value)
                  }
                  hasError={!!form.errors["personalInfo.lastName"]}
                  required
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField
                error={{
                  msg: (form.errors["personalInfo.email"] as string) || "",
                  touched: form.isTouched("personalInfo.email"),
                }}
              >
                <FormLabel htmlFor="email" label="Email Address *" />
                <FormInput
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Enter email address"
                  value={form.values.personalInfo.email}
                  onChange={(e) =>
                    form.setFieldValue("personalInfo.email", e.target.value)
                  }
                  hasError={!!form.errors["personalInfo.email"]}
                  required
                />
              </FormField>
              <FormField
                error={{
                  msg:
                    (form.errors["personalInfo.phoneNumber"] as string) || "",
                  touched: form.isTouched("personalInfo.phoneNumber"),
                }}
              >
                <FormLabel htmlFor="phoneNumber" label="Phone Number" />
                <FormInput
                  id="phoneNumber"
                  type="tel"
                  name="phoneNumber"
                  placeholder="Enter phone number"
                  value={form.values.personalInfo.phoneNumber || ""}
                  onChange={(e) =>
                    form.setFieldValue(
                      "personalInfo.phoneNumber",
                      e.target.value
                    )
                  }
                  hasError={!!form.errors["personalInfo.phoneNumber"]}
                />
              </FormField>
            </div>
          </FormSection>
        ),
      },
      {
        id: "company",
        label: "Company Information",
        subtitle: "Business details and registration",
        icon: <Icon name="bx-buildings" />,
        hasError: hasFieldErrors(["companyName"]),
        isCompleted: !!form.values.companyName,
        content: (
          <FormSection
            title="Company Information"
            description="Enter vendor company details"
          >
            <div className="form-fields">
              <FormField
                error={{
                  msg: (form.errors.companyName as string) || "",
                  touched: form.isTouched("companyName"),
                }}
              >
                <FormLabel htmlFor="companyName" label="Company Name *" />
                <FormInput
                  id="companyName"
                  type="text"
                  name="companyName"
                  placeholder="Enter company name"
                  value={form.values.companyName}
                  onChange={(e) =>
                    form.setFieldValue("companyName", e.target.value)
                  }
                  hasError={!!form.errors.companyName}
                  required
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="businessType" label="Business Type" />
                <Select
                  id="businessType"
                  name="businessType"
                  value={form.values.businessType || ""}
                  onChange={(
                    value: string | React.ChangeEvent<HTMLSelectElement>
                  ) =>
                    form.setFieldValue(
                      "businessType",
                      typeof value === "string" ? value : value.target.value
                    )
                  }
                  options={BUSINESS_TYPE_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                  }))}
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="taxId" label="Tax ID" />
                <FormInput
                  id="taxId"
                  type="text"
                  name="taxId"
                  placeholder="Enter tax ID"
                  value={form.values.taxId || ""}
                  onChange={(e) => form.setFieldValue("taxId", e.target.value)}
                />
              </FormField>
              <FormField>
                <FormLabel
                  htmlFor="registrationNumber"
                  label="Registration Number"
                />
                <FormInput
                  id="registrationNumber"
                  type="text"
                  name="registrationNumber"
                  placeholder="Enter registration number"
                  value={form.values.registrationNumber || ""}
                  onChange={(e) =>
                    form.setFieldValue("registrationNumber", e.target.value)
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
                  type="number"
                  name="yearsInBusiness"
                  placeholder="Enter years in business"
                  value={form.values.yearsInBusiness?.toString() || "0"}
                  onChange={(e) =>
                    form.setFieldValue(
                      "yearsInBusiness",
                      parseInt(e.target.value) || 0
                    )
                  }
                  min="0"
                  max="100"
                />
              </FormField>
            </div>
          </FormSection>
        ),
      },
      {
        id: "services",
        label: "Services Offered",
        subtitle: "Select all services this vendor provides",
        icon: <Icon name="bx-wrench" />,
        hasError: false,
        isCompleted: Object.values(form.values.servicesOffered || {}).some(
          Boolean
        ),
        content: (
          <FormSection
            title="Services Offered"
            description="Select all services this vendor can provide"
          >
            <div className="form-fields">
              <FormField>
                <div className="services-grid">
                  {SERVICE_OPTIONS.map((service) => (
                    <div key={service.id} className="service-item">
                      <Checkbox
                        id={`service-${service.id}`}
                        name={`servicesOffered.${service.id}`}
                        checked={
                          form.values.servicesOffered?.[
                            service.id as keyof typeof form.values.servicesOffered
                          ] || false
                        }
                        onChange={(e) =>
                          form.setFieldValue(
                            `servicesOffered.${service.id}`,
                            e.target.checked
                          )
                        }
                        label={service.label}
                      />
                    </div>
                  ))}
                </div>
              </FormField>
            </div>
          </FormSection>
        ),
      },
      {
        id: "contact",
        label: "Contact Person",
        subtitle: "Primary contact for this vendor",
        icon: <Icon name="bx-id-card" />,
        hasError: hasFieldErrors(["contactPerson.name", "contactPerson.email"]),
        isCompleted: !!form.values.contactPerson?.name,
        content: (
          <FormSection
            title="Contact Person"
            description="Primary contact person for this vendor"
          >
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="contactName" label="Contact Name" />
                <FormInput
                  id="contactName"
                  type="text"
                  name="contactName"
                  placeholder="Enter contact person name"
                  value={form.values.contactPerson?.name || ""}
                  onChange={(e) =>
                    form.setFieldValue("contactPerson.name", e.target.value)
                  }
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="contactJobTitle" label="Job Title" />
                <FormInput
                  id="contactJobTitle"
                  type="text"
                  name="contactJobTitle"
                  placeholder="Enter job title"
                  value={form.values.contactPerson?.jobTitle || ""}
                  onChange={(e) =>
                    form.setFieldValue("contactPerson.jobTitle", e.target.value)
                  }
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="contactEmail" label="Contact Email" />
                <FormInput
                  id="contactEmail"
                  type="email"
                  name="contactEmail"
                  placeholder="Enter contact email"
                  value={form.values.contactPerson?.email || ""}
                  onChange={(e) =>
                    form.setFieldValue("contactPerson.email", e.target.value)
                  }
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="contactPhone" label="Contact Phone" />
                <FormInput
                  id="contactPhone"
                  type="tel"
                  name="contactPhone"
                  placeholder="Enter contact phone"
                  value={form.values.contactPerson?.phone || ""}
                  onChange={(e) =>
                    form.setFieldValue("contactPerson.phone", e.target.value)
                  }
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="contactDepartment" label="Department" />
                <FormInput
                  id="contactDepartment"
                  type="text"
                  name="contactDepartment"
                  placeholder="Enter department"
                  value={form.values.contactPerson?.department || ""}
                  onChange={(e) =>
                    form.setFieldValue(
                      "contactPerson.department",
                      e.target.value
                    )
                  }
                />
              </FormField>
            </div>
          </FormSection>
        ),
      },
      {
        id: "address",
        label: "Business Address",
        subtitle: "Vendor business location",
        icon: <Icon name="bx-map" />,
        hasError: false,
        isCompleted: !!form.values.address?.fullAddress,
        content: (
          <FormSection
            title="Business Address"
            description="Vendor business location details"
          >
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="fullAddress" label="Street Address" />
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
                  value={form.values.address?.fullAddress || ""}
                  onChange={(e) =>
                    form.setFieldValue(
                      "address.fullAddress",
                      (e.target as HTMLInputElement).value
                    )
                  }
                  onPlaceSelected={(place) => {
                    if (!place || !place.address_components) return;
                    const c = place.address_components;
                    form.setValues({
                      ...form.values,
                      address: {
                        ...form.values.address,
                        fullAddress: place.formatted_address,
                        streetNumber: c[0]?.long_name?.toString() ?? "",
                        street: getComponentValue(c, "route"),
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
                      },
                    });
                  }}
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="streetNumber" label="Street Number" />
                <FormInput
                  id="streetNumber"
                  type="text"
                  name="streetNumber"
                  readOnly
                  value={form.values.address?.streetNumber || ""}
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="street" label="Street" />
                <FormInput
                  id="street"
                  type="text"
                  name="street"
                  readOnly
                  value={form.values.address?.street || ""}
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="unitNumber" label="Unit Number" />
                <FormInput
                  id="unitNumber"
                  type="text"
                  name="unitNumber"
                  readOnly
                  value={form.values.address?.unitNumber || ""}
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="city" label="City" />
                <FormInput
                  id="city"
                  type="text"
                  name="city"
                  readOnly
                  value={form.values.address?.city || ""}
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="state" label="State/Province" />
                <FormInput
                  id="state"
                  type="text"
                  name="state"
                  readOnly
                  value={form.values.address?.state || ""}
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="postCode" label="Postal Code" />
                <FormInput
                  id="postCode"
                  type="text"
                  name="postCode"
                  readOnly
                  value={form.values.address?.postCode || ""}
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="country" label="Country" />
                <FormInput
                  id="country"
                  type="text"
                  name="country"
                  readOnly
                  value={form.values.address?.country || ""}
                />
              </FormField>
            </div>
          </FormSection>
        ),
      },
      {
        id: "serviceAreas",
        label: "Service Areas",
        subtitle: "Coverage area and travel distance",
        icon: <Icon name="bx-target-lock" />,
        hasError: false,
        isCompleted: !!form.values.serviceAreas?.maxDistance,
        content: (
          <FormSection
            title="Service Areas"
            description="Define the vendor's service coverage"
          >
            <div className="form-fields">
              <FormField>
                <FormLabel htmlFor="baseLocation" label="Base Location" />
                <FormInput
                  id="baseLocation"
                  type="text"
                  name="baseLocation"
                  placeholder="Enter base location address"
                  value={form.values.serviceAreas?.baseLocation || ""}
                  onChange={(e) =>
                    form.setFieldValue(
                      "serviceAreas.baseLocation",
                      e.target.value
                    )
                  }
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField>
                <FormLabel
                  htmlFor="maxDistance"
                  label="Maximum Service Distance"
                />
                <div className="radio-group">
                  {MAX_DISTANCE_OPTIONS.map((option) => (
                    <FormRadio
                      key={option.value}
                      id={`distance-${option.value}`}
                      name="maxDistance"
                      value={option.value.toString()}
                      checked={
                        form.values.serviceAreas?.maxDistance === option.value
                      }
                      onChange={() =>
                        form.setFieldValue(
                          "serviceAreas.maxDistance",
                          option.value
                        )
                      }
                      label={option.label}
                    />
                  ))}
                </div>
              </FormField>
            </div>
          </FormSection>
        ),
      },
      {
        id: "insurance",
        label: "Insurance Information",
        subtitle: "Insurance coverage details",
        icon: <Icon name="bx-shield-quarter" />,
        hasError: false,
        isCompleted: !!form.values.insuranceInfo?.provider,
        content: (
          <FormSection
            title="Insurance Information"
            description="Vendor insurance coverage details"
          >
            <div className="form-fields">
              <FormField>
                <FormLabel
                  htmlFor="insuranceProvider"
                  label="Insurance Provider"
                />
                <FormInput
                  id="insuranceProvider"
                  type="text"
                  name="insuranceProvider"
                  placeholder="Enter insurance provider name"
                  value={form.values.insuranceInfo?.provider || ""}
                  onChange={(e) =>
                    form.setFieldValue("insuranceInfo.provider", e.target.value)
                  }
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="policyNumber" label="Policy Number" />
                <FormInput
                  id="policyNumber"
                  type="text"
                  name="policyNumber"
                  placeholder="Enter policy number"
                  value={form.values.insuranceInfo?.policyNumber || ""}
                  onChange={(e) =>
                    form.setFieldValue(
                      "insuranceInfo.policyNumber",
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
                  type="number"
                  name="coverageAmount"
                  placeholder="Enter coverage amount"
                  value={
                    form.values.insuranceInfo?.coverageAmount?.toString() || "0"
                  }
                  onChange={(e) =>
                    form.setFieldValue(
                      "insuranceInfo.coverageAmount",
                      parseFloat(e.target.value) || 0
                    )
                  }
                  min="0"
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="expirationDate" label="Expiration Date" />
                <FormInput
                  id="expirationDate"
                  type="date"
                  name="expirationDate"
                  value={
                    form.values.insuranceInfo?.expirationDate
                      ? new Date(form.values.insuranceInfo.expirationDate)
                          .toISOString()
                          .split("T")[0]
                      : ""
                  }
                  onChange={(e) =>
                    form.setFieldValue(
                      "insuranceInfo.expirationDate",
                      e.target.value
                        ? new Date(e.target.value).toISOString()
                        : null
                    )
                  }
                />
              </FormField>
            </div>
          </FormSection>
        ),
      },
    ],
    [
      form.values,
      form.errors,
      hasFieldErrors,
      SERVICE_OPTIONS,
      BUSINESS_TYPE_OPTIONS,
      MAX_DISTANCE_OPTIONS,
    ]
  );

  if (!canEditVendor) return <ForbiddenPage />;

  if (isLoading) return <Loading description="Loading vendor data..." />;

  if (isError) {
    return (
      <div className="page-container">
        <div className="page">
          <p>Error loading vendor data. Please try again.</p>
          <Button
            label="Go Back"
            onClick={() => router.back()}
            className="btn btn-outline"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page edit-property">
        <PageHeader
          title="Edit Vendor"
          headerBtn={
            <div className="flex-row">
              <Button
                className="btn btn-outline mr-2"
                label="Back"
                onClick={() => router.back()}
                icon={<Icon name="bx-arrow-back" />}
              />
              <Button
                label="Save Changes"
                onClick={handleSubmit}
                className="btn-primary"
                icon={<Icon name="bx-save" />}
                disabled={isSubmitting}
              />
            </div>
          }
        />

        <div className="resource-form">
          <AccordionContainer
            items={accordionItems}
            showSidebar={true}
            defaultActiveId="personal"
            ariaLabel="Edit vendor form sections"
            onChange={() => {}}
            showPreviewDrawer={false}
          />

          <div className="form-actions">
            <Button
              className="btn btn-outline"
              label="Cancel"
              icon={<Icon name="bx-x" />}
              onClick={() => router.back()}
            />
            <Button
              label={isSubmitting ? "Updating..." : "Update Vendor"}
              icon={
                <i
                  className={
                    isSubmitting ? "bx bx-loader-alt bx-spin" : "bx bx-check"
                  }
                ></i>
              }
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface UserEditViewProps {
  cuid: string;
  uid: string;
  userType: "employee" | "vendor" | null;
}

export function UserEditView({ cuid, uid, userType }: UserEditViewProps) {
  if (!userType) {
    return (
      <div className="page-container">
        <div className="page">
          <p>
            Invalid user type. Please specify ?type=employee or ?type=vendor
          </p>
        </div>
      </div>
    );
  }

  if (userType === "vendor") {
    return <VendorEditContent cuid={cuid} uid={uid} />;
  }

  return <EmployeeEditContent cuid={cuid} uid={uid} />;
}
