"use client";

import React, { use } from "react";
import { Icon } from "@components/Icon";
import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { withClientAccess } from "@hooks/permissionHOCs";
import { TabContainer } from "@components/Tab/components";
import { withPageAccess } from "@src/components/PageAccessHOC";
import { FormIssuesSummary } from "@components/FormIssuesSummary";
import { EmailChangePendingBanner } from "@components/EmailChangePendingBanner";

import { useTenantFormBase, useTenantEditForm } from "../../hooks";
import {
  RentalReferencesTab,
  EmergencyContactTab,
  PersonalInfoTab,
  EmploymentTab,
  PetsTab,
} from "./tabs";

interface TenantEditPageProps {
  params: Promise<{
    cuid: string;
    uid: string;
  }>;
}

const TenantEditPage = ({ params }: TenantEditPageProps) => {
  const { cuid, uid } = use(params);
  const router = useRouter();

  const {
    tenantForm,
    activeTab,
    setActiveTab,
    getSectionIssues,
    addEmployerInfo,
    removeEmployerInfo,
    addRentalReference,
    removeRentalReference,
    addPet,
    removePet,
  } = useTenantFormBase();

  const { isDataLoading, isSubmitting, handleUpdate, emailChangeBanner } =
    useTenantEditForm({
      tenantForm,
      cuid,
      uid,
    });

  const handleBack = () => {
    router.back();
  };

  if (isDataLoading) {
    return <Loading description="Loading tenant data..." />;
  }

  const tabItems: TabItem[] = [
    {
      id: "personal",
      label: "Personal Info",
      icon: <Icon name="bx-user" />,
      content: (
        <PersonalInfoTab
          tenantForm={tenantForm}
          emailNotice={<EmailChangePendingBanner {...emailChangeBanner} />}
        />
      ),
    },
    {
      id: "employment",
      label: "Employment",
      icon: <Icon name="bx-briefcase" />,
      content: (
        <EmploymentTab
          tenantForm={tenantForm}
          addEmployerInfo={addEmployerInfo}
          removeEmployerInfo={removeEmployerInfo}
        />
      ),
    },
    {
      id: "references",
      label: "References",
      icon: <Icon name="bx-home" />,
      content: (
        <RentalReferencesTab
          tenantForm={tenantForm}
          addRentalReference={addRentalReference}
          removeRentalReference={removeRentalReference}
        />
      ),
    },
    {
      id: "pets",
      label: "Pets",
      icon: <Icon name="bx-bone" />,
      content: (
        <PetsTab
          tenantForm={tenantForm}
          addPet={addPet}
          removePet={removePet}
        />
      ),
    },
    {
      id: "emergency",
      label: "Emergency Contact",
      icon: <Icon name="bx-phone" />,
      content: <EmergencyContactTab tenantForm={tenantForm} />,
    },
  ];

  return (
    <div className="page tenant-edit">
      <PageHeader
        title="Edit Tenant"
        withBreadcrumb={true}
        headerBtn={
          <div className="flex-row">
            <Button
              className="btn btn-default"
              label="Back"
              icon={<Icon name="bx-arrow-back" />}
              onClick={handleBack}
              disabled={isSubmitting}
            />
            <Button
              type="submit"
              form="tenant-form"
              label="Save Changes"
              onClick={handleUpdate}
              className="btn-primary"
              icon={<Icon name="bx-save" />}
              disabled={!tenantForm.isValid() || isSubmitting}
              loading={isSubmitting}
              loadingText="Saving..."
            />
          </div>
        }
      />

      <div className="resource-form">
        <Form id="tenant-form" onSubmit={handleUpdate} disabled={isSubmitting}>
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            requestedTab={activeTab}
            onChange={setActiveTab}
            scrollOnChange={false}
            ariaLabel="Tenant information tabs"
          />
          <div className="form-actions">
            <Button
              className="btn btn-default btn-grow"
              label="Cancel"
              onClick={handleBack}
            />
            <FormIssuesSummary
              grow
              issues={
                isSubmitting || tenantForm.isValid()
                  ? []
                  : getSectionIssues(
                      tabItems.map((tab) => ({
                        id: tab.id,
                        label: tab.label as string,
                      }))
                    )
              }
              onGoToSection={(tabId) => {
                setActiveTab(tabId);
                tenantForm.validate();
              }}
              action="save these changes"
            >
              <Button
                type="submit"
                className="btn btn-primary btn-grow"
                label={isSubmitting ? "Saving..." : "Save Changes"}
                disabled={!tenantForm.isValid() || isSubmitting}
                icon={<Icon name="bx-save" />}
              />
            </FormIssuesSummary>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default withClientAccess(
  withPageAccess(TenantEditPage, {
    requiredPermission: (p) => p.isAdmin,
  }),
  { navKey: "users.tenants" }
);
