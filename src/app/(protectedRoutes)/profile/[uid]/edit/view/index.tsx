import React from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { AccordionContainer } from "@components/Accordion";
import { IPhoneVerification } from "@interfaces/sms.interface";
import { AccordionItem } from "@components/Accordion/interface";
import { ProfileFormValues } from "@validations/profile.validations";
import { EmailChangePendingBanner } from "@components/Banner/EmailChangePendingBanner";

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
  phoneVerification?: IPhoneVerification;
  onVerifyPhone?: () => void;
  isVerificationSending?: boolean;
  /** Notification preferences are only editable on your own profile. */
  isOwnProfile?: boolean;
  emailChange?: {
    currentEmail: string;
    pendingEmail: string | null;
    onResend: () => void;
    onCancel: () => void;
    isBusy: boolean;
  };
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
  phoneVerification,
  onVerifyPhone,
  isVerificationSending,
  isOwnProfile = false,
  emailChange,
}: ProfileEditViewProps) {
  const [phoneBannerDismissed, setPhoneBannerDismissed] = React.useState(false);
  const accordionItems: AccordionItem[] = React.useMemo(() => {
    const items = [
      {
        id: "photo",
        label: "Profile Photo",
        subtitle: "Upload or change your profile picture",
        icon: <Icon name="bx-image" />,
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
        icon: <Icon name="bx-user" />,
        hasError: hasTabErrors("personal"),
        content: (
          <PersonalInfoTab
            profileForm={profileForm}
            handleNestedChange={handleNestedChange}
            phoneVerification={phoneVerification}
            onVerifyPhone={onVerifyPhone}
            isVerificationSending={isVerificationSending}
            canEditEmail={isOwnProfile}
            emailNotice={
              emailChange && (
                <EmailChangePendingBanner
                  pendingEmail={emailChange.pendingEmail}
                  currentEmail={emailChange.currentEmail}
                  onResend={emailChange.onResend}
                  onCancel={emailChange.onCancel}
                  isBusy={emailChange.isBusy}
                />
              )
            }
          />
        ),
      },
      {
        id: "settings",
        label: "Settings",
        subtitle: "Configure your account preferences",
        icon: <Icon name="bx-cog" />,
        hasError: hasTabErrors("settings"),
        content: (
          <SettingsTab
            profileForm={profileForm}
            handleNestedChange={handleNestedChange}
            isOwnProfile={isOwnProfile}
          />
        ),
      },
      {
        id: "documents",
        label: "Documents",
        subtitle: "View and manage your documents",
        icon: <Icon name="bx-file" />,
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
        icon: <Icon name="bx-shield" />,
        hasError: hasTabErrors("security"),
        content: <SecurityTab />,
      },
    ];

    return items;
  }, [
    profileForm.errors,
    profileForm.values,
    handleNestedChange,
    handleProfilePhotoChange,
    hasTabErrors,
    phoneVerification,
    onVerifyPhone,
    isVerificationSending,
    isOwnProfile,
    emailChange,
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
              icon={<Icon name="bx-arrow-back" />}
              onClick={handleBack}
            />
            <Button
              type="submit"
              form="profile-form"
              label="Save Changes"
              onClick={handleUpdate}
              className="btn-primary"
              icon={<Icon name="bx-save" />}
              disabled={!profileForm.isValid() || isSubmitting}
            />
          </div>
        }
      />

      {phoneVerification &&
        !phoneVerification.verified &&
        !phoneBannerDismissed &&
        profileForm.values.personalInfo?.phoneNumber && (
          <Banner
            type="info"
            icon="bx-phone"
            title="Verify your phone number"
            description="Verify your phone to receive SMS notifications for maintenance updates, lease reminders, and more."
            dismissible
            onDismiss={() => setPhoneBannerDismissed(true)}
            actions={
              onVerifyPhone
                ? [
                    {
                      label: "Verify Now",
                      onClick: onVerifyPhone,
                      variant: "primary" as const,
                    },
                  ]
                : []
            }
          />
        )}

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
