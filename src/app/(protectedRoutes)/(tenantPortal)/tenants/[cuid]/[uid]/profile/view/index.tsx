import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TabContainer } from "@components/Tab/components";
import { UserProfileHeader } from "@components/UserManagement";
import { useProfileCompletion } from "@hooks/useProfileCompletion";
import { getAvatarUrl } from "@app/(protectedRoutes)/profile/utils/profileMedia";

import {
  EmergencyContactTab,
  OverviewTab,
  SettingsTab,
  PetsTab,
} from "../components/tabs";

interface TenantProfileViewProps {
  uid: string;
  tenant: Record<string, any> | null | undefined;
  isLoading: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  handleEditProfile: () => void;
  handleBack: () => void;
}

export function TenantProfileView({
  tenant,
  isLoading,
  activeTab,
  setActiveTab,
  handleEditProfile,
  handleBack,
}: TenantProfileViewProps) {
  const { data: completionData } = useProfileCompletion();
  const tabItems: TabItem[] = useMemo(() => {
    if (!tenant) return [];

    const p = tenant.profile ?? {};
    const settings = p.settings ?? {};
    const policies = p.policies ?? {};
    const tenantInfo = tenant.tenantInfo ?? {};

    return [
      {
        id: "overview",
        label: "Overview",
        icon: <Icon name="bx-user" />,
        content: (
          <OverviewTab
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
        content: <SettingsTab settings={settings} policies={policies} />,
      },
      {
        id: "emergency",
        label: "Emergency Contact",
        icon: <Icon name="bx-phone" />,
        content: (
          <EmergencyContactTab emergencyContact={tenantInfo.emergencyContact} />
        ),
      },
      {
        id: "pets",
        label: "Pets",
        icon: <Icon name="bx-bone" />,
        content: <PetsTab pets={tenantInfo.pets ?? []} />,
      },
    ];
  }, [tenant]);

  if (isLoading) {
    return <Loading description="Loading your profile..." size="regular" />;
  }

  if (!tenant) {
    return (
      <EmptyState
        type="error"
        title="Profile Not Found"
        description="Unable to load your profile. Please try again later."
      />
    );
  }

  const p = tenant.profile ?? {};
  const tenantInfo = tenant.tenantInfo ?? {};
  const settings = p.settings ?? {};

  const activeLeases: any[] = tenantInfo.activeLeases ?? [];
  const activeLease = activeLeases[0];

  const fullName =
    p.displayName || `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim() || "N/A";

  const initials =
    `${p.firstName?.[0] ?? ""}${p.lastName?.[0] ?? ""}`.toUpperCase() || "?";

  const statistics: Record<string, string | number> = {
    "Login Type": settings.loginType ?? "N/A",
    "Time Zone": settings.timeZone ?? "N/A",
    Language: settings.lang?.toUpperCase() ?? "N/A",
    Theme: settings.theme
      ? settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)
      : "N/A",
  };

  return (
    <div className="page profile-view tenant-portal-profile">
      <PageHeader title="" subtitle="" withBreadcrumb={false} />

      <div className="employee-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName,
              initials,
              avatar: getAvatarUrl(p.avatar) || undefined,
            },
            status: activeLeases.length > 0 ? "active" : "inactive",
            metaInfo: {
              primary: "Tenant",
              secondary:
                activeLease?.propertyAddress ?? p.location ?? undefined,
              tertiary: activeLease?.unitNumber
                ? `Unit ${activeLease.unitNumber}`
                : undefined,
            },
            tags: [
              {
                type: "employment" as const,
                label: "Tenant",
                icon: "bx bx-home-alt",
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
            ariaLabel="Tenant profile tabs"
          />
        </div>
      </div>
    </div>
  );
}
