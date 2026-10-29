import React from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { AccordionContainer } from "@components/Accordion";
import { PendingMediaStatus } from "@store/pendingMedia.store";
import { IPhoneVerification } from "@interfaces/sms.interface";
import { AccordionItem } from "@components/Accordion/interface";
import type { EmailChangeBannerProps } from "@hooks/useEmailChange";
import { ProfileFormValues } from "@validations/profile.validations";
import { FormIssuesSummary, FormIssue } from "@components/FormIssuesSummary";
import { EmailChangePendingBanner } from "@components/EmailChangePendingBanner";

import {
  PersonalInfoTab,
  ProfilePhotoTab,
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
  getSectionIssues: (sections: { id: string; label: string }[]) => FormIssue[];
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
  emailChangeBanner?: EmailChangeBannerProps;
  avatarUploadStatus?: PendingMediaStatus;
}

export function ProfileEditView({
  activeTab,
  profileData,
  profileForm,
  handleNestedChange,
  handleProfilePhotoChange,
  setActiveTab,
  getSectionIssues,
  hasTabErrors,
  isDataLoading,
  isSubmitting,
  handleUpdate,
  handleBack,
  phoneVerification,
  onVerifyPhone,
  isVerificationSending,
  isOwnProfile = false,
  emailChangeBanner,
  avatarUploadStatus,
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
            uploadStatus={avatarUploadStatus}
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
              emailChangeBanner && (
                <EmailChangePendingBanner {...emailChangeBanner} />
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
    emailChangeBanner,
    avatarUploadStatus,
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
              disabled={isSubmitting}
            />
            <Button
              type="submit"
              form="profile-form"
              label="Save Changes"
              onClick={handleUpdate}
              className="btn-primary"
              icon={<Icon name="bx-save" />}
              disabled={!profileForm.isValid() || isSubmitting}
              loading={isSubmitting}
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
                      loading: isVerificationSending,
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
            <FormIssuesSummary
              grow
              issues={
                isSubmitting || profileForm.isValid()
                  ? []
                  : getSectionIssues(
                      accordionItems.map((item) => ({
                        id: item.id,
                        label: item.label as string,
                      }))
                    )
              }
              onGoToSection={(sectionId) => {
                setActiveTab(sectionId);
                profileForm.validate();
              }}
              action="save your profile"
            >
              <Button
                type="submit"
                label="Save Profile"
                className="btn btn-primary btn-grow"
                disabled={!profileForm.isValid() || isSubmitting}
              />
            </FormIssuesSummary>
          </div>
        </Form>
      </div>
    </div>
  );
}
