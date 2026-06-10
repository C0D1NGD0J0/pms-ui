import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { TabContainer } from "@components/Tab/components";
import { UserProfileHeader } from "@components/UserManagement";
import { IProfileCompletion } from "@interfaces/user.interface";

import { ProfileSettingsTab, OverviewTab } from "../components/tabs";

interface ProfileTag {
  type: "employment" | "achievement" | "permission";
  label: string;
  icon: string;
}

interface ProfileData {
  personalInfo?: {
    displayName?: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    email?: string;
    location?: string;
  };
}

interface ProfileSettings {
  theme?: string;
  lang?: string;
  timeZone?: string;
  loginType?: string;
  gdprSettings?: { dataProcessingConsent?: boolean };
  notifications?: {
    emailNotifications?: boolean;
    inAppNotifications?: boolean;
    maintenance?: boolean;
    payments?: boolean;
    system?: boolean;
    announcements?: boolean;
  };
}

interface ProfilePolicies {
  tos?: { accepted?: boolean };
  marketing?: { accepted?: boolean };
}

export interface ProfileViewProps {
  uid: string;
  isLoading: boolean;
  profileData: ProfileData | null | undefined;
  completionData: IProfileCompletion | null | undefined;
  isOwnProfile: boolean;
  initials: string;
  tags: ProfileTag[];
  statistics: Record<string, string | number>;
  settings: ProfileSettings | undefined;
  policies: ProfilePolicies | undefined;
  roles: string[];
  userType: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  fullName: string;
  avatar: string | undefined;
  isActive: boolean | undefined;
  location: string | undefined;
  primaryLabel: string;
  rolesFormatted: string | undefined;
  handlePrimaryAction: () => void;
  handleBack: () => void;
}

export function ProfileView({
  uid,
  isLoading,
  profileData,
  completionData,
  isOwnProfile,
  initials,
  tags,
  statistics,
  settings,
  policies,
  activeTab,
  setActiveTab,
  fullName,
  avatar,
  isActive,
  location,
  primaryLabel,
  rolesFormatted,
  handlePrimaryAction,
  handleBack,
}: ProfileViewProps) {
  if (isLoading) {
    return <Loading size="regular" description="Loading profile..." />;
  }

  const tabItems: TabItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <Icon name="bx-user" />,
      content: (
        <OverviewTab
          profileData={profileData ?? {}}
          completionData={completionData ?? undefined}
          uid={uid}
          isOwnProfile={isOwnProfile}
        />
      ),
    },
    {
      id: "settings",
      label: "Settings",
      icon: <Icon name="bx-cog" />,
      content: <ProfileSettingsTab settings={settings} policies={policies} />,
    },
  ];

  return (
    <div className="page profile-view">
      <PageHeader title="" subtitle="" withBreadcrumb={true} />

      <div className="employee-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName,
              initials,
              avatar,
            },
            status: isActive ? "active" : "inactive",
            metaInfo: {
              primary: primaryLabel,
              secondary: location || undefined,
              tertiary: rolesFormatted,
            },
            tags,
            statistics,
          }}
          primaryAction={{
            label: isOwnProfile ? "Edit Profile" : "Send Message",
            isVisible: true,
            icon: (
              <i className={`bx ${isOwnProfile ? "bx-edit" : "bx-message"}`} />
            ),
            onClick: handlePrimaryAction,
          }}
          secondaryAction={{
            label: "Back",
            isVisible: true,
            icon: <Icon name="bx-arrow-back" />,
            onClick: handleBack,
          }}
        />

        <div className="employee-tabs">
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={setActiveTab}
            scrollOnChange={false}
            ariaLabel="Profile information tabs"
          />
        </div>
      </div>
    </div>
  );
}
