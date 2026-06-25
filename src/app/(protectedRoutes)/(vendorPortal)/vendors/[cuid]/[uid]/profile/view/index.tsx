import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TabContainer } from "@components/Tab/components";
import { UserProfileHeader } from "@components/UserManagement";
import { useProfileCompletion } from "@hooks/useProfileCompletion";

import { PersonalInfoTab, SettingsTab } from "../components";

interface VendorProfileViewProps {
  vendor: Record<string, any> | null | undefined;
  isLoading: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  handleEditProfile: () => void;
  isPhoneVerified?: boolean;
  smsConsented?: boolean;
  handleSMSConsentChange?: (consented: boolean) => void;
}

export function VendorProfileView({
  vendor,
  isLoading,
  activeTab,
  setActiveTab,
  handleEditProfile,
  isPhoneVerified,
  smsConsented,
  handleSMSConsentChange,
}: VendorProfileViewProps) {
  const { user } = useAuth();
  const { data: completionData } = useProfileCompletion();

  const preferences = user?.preferences ?? {};
  const gdpr = (user as any)?.gdpr ?? {};

  const tabItems: TabItem[] = useMemo(() => {
    if (!vendor) return [];

    const p = vendor.profile ?? {};

    return [
      {
        id: "personal-info",
        label: "Personal Info",
        icon: <Icon name="bx-user" />,
        content: (
          <PersonalInfoTab
            profile={p}
            completionData={completionData}
            onEditProfile={handleEditProfile}
          />
        ),
      },
      {
        id: "settings",
        label: "Settings",
        icon: <Icon name="bx-cog" />,
        content: (
          <SettingsTab
            preferences={preferences}
            gdpr={gdpr}
            isPhoneVerified={isPhoneVerified}
            smsConsented={smsConsented}
            onSMSConsentChange={handleSMSConsentChange}
          />
        ),
      },
    ];
  }, [
    vendor,
    completionData,
    handleEditProfile,
    preferences,
    gdpr,
    isPhoneVerified,
    smsConsented,
    handleSMSConsentChange,
  ]);

  if (isLoading) {
    return <Loading description="Loading your profile..." size="regular" />;
  }

  if (!vendor) {
    return (
      <EmptyState
        type="error"
        title="Profile Not Found"
        description="Unable to load your profile. Please try again later."
      />
    );
  }

  const p = vendor.profile ?? {};

  const fullName =
    p.displayName || `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim() || "N/A";

  const initials =
    `${p.firstName?.[0] ?? ""}${p.lastName?.[0] ?? ""}`.toUpperCase() || "?";

  const statistics: Record<string, string | number> = {
    "Login Type": (p as any).loginType ?? "N/A",
    "Time Zone": preferences.timezone ?? "N/A",
    Language: preferences.lang?.toUpperCase() ?? "N/A",
    Theme: preferences.theme
      ? preferences.theme.charAt(0).toUpperCase() + preferences.theme.slice(1)
      : "N/A",
  };

  return (
    <div className="page profile-view vendor-portal-profile">
      <PageHeader title="" subtitle="" withBreadcrumb={false} />

      <div className="employee-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName,
              initials,
              avatar: p.avatar?.url,
            },
            status: p.isActive ? "active" : "inactive",
            metaInfo: {
              primary: "Vendor",
              secondary: p.email || undefined,
              tertiary: p.phoneNumber || undefined,
            },
            tags: [
              {
                type: "employment" as const,
                label: "Vendor",
                icon: "bx bx-user-check",
              },
            ],
            statistics,
          }}
          primaryAction={{
            label: "Edit Profile",
            isVisible: true,
            icon: <Icon name="bx-edit" />,
            onClick: handleEditProfile,
          }}
          secondaryAction={{
            label: "Back",
            isVisible: false,
            icon: <Icon name="bx-arrow-back" />,
            onClick: () => {},
          }}
        />

        <div className="employee-tabs">
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={setActiveTab}
            scrollOnChange={false}
            ariaLabel="Vendor profile tabs"
          />
        </div>
      </div>
    </div>
  );
}
