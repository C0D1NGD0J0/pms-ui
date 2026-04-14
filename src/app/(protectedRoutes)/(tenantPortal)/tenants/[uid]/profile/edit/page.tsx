"use client";

import React, { use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { Button, Form } from "@components/FormElements";
import { AccordionContainer } from "@components/Accordion";
import { PageHeader } from "@components/PageElements/Header";
import { AccordionItem } from "@components/Accordion/interface";
import { useTenantFormBase, useTenantEditForm } from "@users/tenants/hooks";
import {
  EmergencyContactTab,
  RentalReferencesTab,
  PersonalInfoTab,
  EmploymentTab,
  PetsTab,
} from "@users/tenants/[uid]/edit/tabs";

interface TenantProfileEditPageProps {
  params: Promise<{ uid: string }>;
}

export default function TenantProfileEditPage({
  params,
}: TenantProfileEditPageProps) {
  const { uid } = use(params);
  const router = useRouter();
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const backUrl = `/tenants/${uid}/profile`;

  const {
    tenantForm,
    activeTab,
    setActiveTab,
    hasTabErrors,
    addPet,
    removePet,
    addEmployerInfo,
    removeEmployerInfo,
    addRentalReference,
    removeRentalReference,
  } = useTenantFormBase();

  const { isDataLoading, isSubmitting, handleUpdate } = useTenantEditForm({
    tenantForm,
    cuid,
    uid,
  });

  const pi = tenantForm.values.personalInfo;
  const ec = tenantForm.values.tenantInfo.emergencyContact;
  const pets = tenantForm.values.tenantInfo.pets;
  const employers = tenantForm.values.tenantInfo.employerInfo;
  const rentalRefs = tenantForm.values.tenantInfo.rentalReferences;

  const accordionItems: AccordionItem[] = React.useMemo(
    () => [
      {
        id: "personal",
        label: "Personal Info",
        icon: <i className="bx bx-user" />,
        hasError: hasTabErrors("personal"),
        isCompleted: !!(pi.firstName && pi.lastName && pi.email),
        content: <PersonalInfoTab tenantForm={tenantForm} hideHeader />,
      },
      {
        id: "pets",
        label: "Pets",
        icon: <i className="bx bx-bone" />,
        hasError: hasTabErrors("pets"),
        isCompleted: pets.length > 0,
        content: (
          <PetsTab
            tenantForm={tenantForm}
            addPet={addPet}
            removePet={removePet}
            hideHeader
          />
        ),
      },
      {
        id: "emergency",
        label: "Emergency Contact",
        icon: <i className="bx bx-phone" />,
        hasError: hasTabErrors("emergency"),
        isCompleted: !!ec?.name,
        content: <EmergencyContactTab tenantForm={tenantForm} hideHeader />,
      },
      {
        id: "employment",
        label: "Employment",
        icon: <i className="bx bx-briefcase" />,
        hasError: hasTabErrors("employment"),
        isCompleted: employers.length > 0,
        content: (
          <EmploymentTab
            tenantForm={tenantForm}
            addEmployerInfo={addEmployerInfo}
            removeEmployerInfo={removeEmployerInfo}
          />
        ),
      },
      {
        id: "rentalReferences",
        label: "Rental References",
        icon: <i className="bx bx-building-house" />,
        hasError: hasTabErrors("rentalReferences"),
        isCompleted: rentalRefs.length > 0,
        content: (
          <RentalReferencesTab
            tenantForm={tenantForm}
            addRentalReference={addRentalReference}
            removeRentalReference={removeRentalReference}
          />
        ),
      },
    ],
    [
      tenantForm.errors,
      tenantForm.values,
      addPet,
      removePet,
      addEmployerInfo,
      removeEmployerInfo,
      addRentalReference,
      removeRentalReference,
    ]
  );

  if (isDataLoading) {
    return <Loading description="Loading your profile..." size="regular" />;
  }

  return (
    <div className="page profile-edit">
      <PageHeader
        title="Edit Profile"
        subtitle="Update your personal information and contact details"
        withBreadcrumb={false}
        headerBtn={
          <div className="header-actions">
            <Button
              label="Cancel"
              className="btn btn-outline"
              onClick={() => router.push(backUrl)}
              icon={<i className="bx bx-x" />}
            />
            <Button
              type="submit"
              form="tenant-profile-form"
              label={isSubmitting ? "Saving..." : "Save Changes"}
              onClick={handleUpdate}
              className="btn btn-primary"
              icon={<i className="bx bx-save" />}
              disabled={isSubmitting}
            />
          </div>
        }
      />

      <div className="resource-form">
        <Form
          id="tenant-profile-form"
          onSubmit={handleUpdate}
          disabled={isSubmitting}
        >
          <AccordionContainer
            items={accordionItems}
            defaultActiveId={activeTab}
            onChange={setActiveTab}
            showSidebar={true}
            ariaLabel="Edit tenant profile"
          />
          <div className="form-actions">
            <Button
              label="Cancel"
              className="btn btn-outline btn-grow"
              onClick={() => router.push(backUrl)}
              icon={<i className="bx bx-x" />}
            />
            <Button
              type="submit"
              className="btn btn-primary btn-grow"
              label={isSubmitting ? "Saving..." : "Save Changes"}
              disabled={isSubmitting}
              icon={<i className="bx bx-save" />}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
