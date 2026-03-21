"use client";

import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { Button, Form } from "@components/FormElements";
import { TabContainer } from "@components/Tab/components";
import { PageHeader } from "@components/PageElements/Header";
import { useTenantFormBase, useTenantEditForm } from "@users/tenants/hooks";
import {
  EmergencyContactTab,
  PersonalInfoTab,
  PetsTab,
} from "@users/tenants/[uid]/edit/tabs";

interface TenantProfilePageProps {
  params: Promise<{ uid: string }>;
}

export default function TenantProfilePage({ params }: TenantProfilePageProps) {
  const { uid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const {
    tenantForm,
    activeTab,
    setActiveTab,
    addPet,
    removePet,
  } = useTenantFormBase();

  const { isDataLoading, isSubmitting, handleUpdate } = useTenantEditForm({
    tenantForm,
    cuid,
    uid,
  });

  if (isDataLoading) {
    return <Loading description="Loading your profile..." size="regular" />;
  }

  const tabItems: TabItem[] = [
    {
      id: "personal",
      label: "Personal Info",
      icon: <i className="bx bx-user"></i>,
      content: <PersonalInfoTab tenantForm={tenantForm} />,
    },
    {
      id: "pets",
      label: "Pets",
      icon: <i className="bx bx-bone"></i>,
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
      icon: <i className="bx bx-phone"></i>,
      content: <EmergencyContactTab tenantForm={tenantForm} />,
    },
  ];

  return (
    <div className="page tenant-portal-profile">
      <PageHeader
        title="My Profile"
        subtitle="Update your personal information and contact details"
        withBreadcrumb={false}
        headerBtn={
          <Button
            type="submit"
            form="tenant-profile-form"
            label={isSubmitting ? "Saving..." : "Save Changes"}
            onClick={handleUpdate}
            className="btn-primary"
            icon={<i className="bx bx-save"></i>}
            disabled={!tenantForm.isValid() || isSubmitting}
          />
        }
      />

      <div className="resource-form">
        <Form
          id="tenant-profile-form"
          onSubmit={handleUpdate}
          disabled={isSubmitting}
        >
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={setActiveTab}
            scrollOnChange={false}
            ariaLabel="Profile tabs"
          />
          <div className="form-actions">
            <Button
              type="submit"
              className="btn btn-primary btn-grow"
              label={isSubmitting ? "Saving..." : "Save Changes"}
              disabled={!tenantForm.isValid() || isSubmitting}
              icon={<i className="bx bx-save"></i>}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
