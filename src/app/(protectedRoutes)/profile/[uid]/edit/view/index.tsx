import React from "react";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { AccordionContainer } from "@components/Accordion";
import { AccordionItem } from "@components/Accordion/interface";
import { ProfileFormValues } from "@validations/profile.validations";

import {
  PersonalInfoTab,
  ProfilePhotoTab,
  DocumentsTab,
  SecurityTab,
  SettingsTab,
} from "../../components/index";

export interface ProfileEditViewProps {
  uid: string;
  activeTab: string;
  profileData: any;
  profileForm: UseFormReturnType<ProfileFormValues>;
  handleNestedChange: (section: string, field: string, value: unknown) => void;
  handleProfilePhotoChange: (file: File | null) => void;
  setActiveTab: (tab: string) => void;
  hasTabErrors: (tabId: string) => boolean;
  isDataLoading: boolean;
  isSubmitting: boolean;
  handleUpdate: (e?: React.FormEvent<HTMLFormElement>) => void;
  handleBack: () => void;
}

export function ProfileEditView({
  activeTab,
  profileData,
  profileForm,
  handleNestedChange,
  handleProfilePhotoChange,
  setActiveTab,
  hasTabErrors,
  isDataLoading,
  isSubmitting,
  handleUpdate,
  handleBack,
}: ProfileEditViewProps) {
  const accordionItems: AccordionItem[] = React.useMemo(() => {
    const items = [
      {
        id: "photo",
        label: "Profile Photo",
        subtitle: "Upload or change your profile picture",
        icon: <i className="bx bx-image"></i>,
        hasError: false,
        content: (
          <ProfilePhotoTab
            profileForm={profileForm}
            handleNestedChange={handleNestedChange}
            handleProfilePhotoChange={handleProfilePhotoChange}
          />
        ),
      },
      {
        id: "personal",
        label: "Personal Info",
        subtitle: "Update your personal details",
        icon: <i className="bx bx-user"></i>,
        hasError: hasTabErrors("personal"),
        content: (
          <PersonalInfoTab
            profileForm={profileForm}
            handleNestedChange={handleNestedChange}
          />
        ),
      },
      {
        id: "settings",
        label: "Settings",
        subtitle: "Configure your account preferences",
        icon: <i className="bx bx-cog"></i>,
        hasError: hasTabErrors("settings"),
        content: (
          <SettingsTab
            profileForm={profileForm}
            handleNestedChange={handleNestedChange}
          />
        ),
      },
      {
        id: "documents",
        label: "Documents",
        subtitle: "View and manage your documents",
        icon: <i className="bx bx-file"></i>,
        hasError: hasTabErrors("documents"),
        content: (
          <DocumentsTab
            profileForm={profileForm}
            handleNestedChange={handleNestedChange}
          />
        ),
      },
      {
        id: "security",
        label: "Security",
        subtitle: "Update security settings and password",
        icon: <i className="bx bx-shield"></i>,
        hasError: hasTabErrors("security"),
        content: (
          <SecurityTab
            profileForm={profileForm}
            handleNestedChange={handleNestedChange}
          />
        ),
      },
    ];

    return items;
  }, [
    profileForm.errors,
    profileForm.values,
    handleNestedChange,
    handleProfilePhotoChange,
  ]);

  if (isDataLoading || !profileData) {
    return <Loading size="regular" description="Loading profile data..." />;
  }

  return (
    <div className="page profile-edit">
      <PageHeader
        title="Edit Profile"
        withBreadcrumb={true}
        headerBtn={
          <div className="flex-row">
            <Button
              className="btn btn-default"
              label="Back"
              icon={<i className="bx bx-arrow-back"></i>}
              onClick={handleBack}
            />
            <Button
              type="submit"
              form="profile-form"
              label="Save Changes"
              onClick={handleUpdate}
              className="btn-primary"
              icon={<i className="bx bx-save"></i>}
              disabled={!profileForm.isValid() || isSubmitting}
            />
          </div>
        }
      />

      <div className="resource-form">
        <Form id="profile-form" onSubmit={handleUpdate} disabled={isSubmitting}>
          <AccordionContainer
            items={accordionItems}
            defaultActiveId={activeTab}
            onChange={setActiveTab}
            showSidebar={true}
            ariaLabel="Profile settings"
          />
          <div className="form-actions">
            <Button
              className="btn btn-default btn-grow"
              label="Cancel"
              onClick={handleBack}
            />
            <Button
              type="submit"
              label="Save Profile"
              className="btn btn-primary btn-grow"
              disabled={!profileForm.isValid() || isSubmitting}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
