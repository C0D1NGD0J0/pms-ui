"use client";
import Link from "next/link";
import { useAuth } from "@src/store";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { ListItem } from "@components/ListItem/ListItem";
import { TabContainer } from "@components/Tab/components";
import { UserProfileHeader } from "@components/UserManagement";
import { useProfileCompletion } from "@hooks/useProfileCompletion";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { useGetProfileInfo } from "../hooks";

interface ProfileViewPageProps {
  params: Promise<{ uid: string }>;
}

const ProfileViewPage: React.FC<ProfileViewPageProps> = ({ params }) => {
  const { uid } = React.use(params);
  const { user } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const isOwnProfile = uid === user?.uid;
  const { isLoading, data } = useGetProfileInfo(user?.client.cuid ?? "", uid);
  const { data: completionData } = useProfileCompletion();

  if (isLoading) {
    return <Loading size="regular" description="Loading profile..." />;
  }

  const p = data?.personalInfo;
  const settings = data?.settings;
  const policies = data?.policies;
  const roles: string[] = (data?.roles as string[]) ?? [];
  const userType: string = (data?.userType as string) ?? "";

  const initials =
    `${p?.firstName?.[0] ?? ""}${p?.lastName?.[0] ?? ""}`.toUpperCase() || "?";

  const getPrimaryLabel = (type: string, userRoles: string[]): string => {
    if (userRoles.includes("super-admin")) return "Account Holder";
    if (userRoles.includes("admin")) return "Administrator";
    return type ? type.charAt(0).toUpperCase() + type.slice(1) : "User";
  };

  const getTagType = (
    role: string
  ): "employment" | "achievement" | "permission" => {
    if (role === "super-admin" || role === "admin") return "permission";
    return "employment";
  };

  const formatRoleLabel = (role: string) =>
    role
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const tags = roles.map((role) => ({
    type: getTagType(role),
    label: formatRoleLabel(role),
    icon: "bx bx-user-check",
  }));

  const statistics: Record<string, string | number> = {
    "Login Type": settings?.loginType ?? "N/A",
    "Time Zone": settings?.timeZone ?? "N/A",
    Language: settings?.lang?.toUpperCase() ?? "N/A",
    Theme: settings?.theme
      ? settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)
      : "N/A",
  };

  const overviewItems = [
    { icon: "bx-user", label: "Display Name", value: p?.displayName },
    { icon: "bx-user-detail", label: "First Name", value: p?.firstName },
    { icon: "bx-user-detail", label: "Last Name", value: p?.lastName },
    { icon: "bx-phone", label: "Phone Number", value: p?.phoneNumber },
    { icon: "bx-envelope", label: "Email", value: p?.email },
    { icon: "bx-map", label: "Location", value: p?.location },
  ];

  const settingsItems = [
    {
      icon: "bx-palette",
      label: "Theme",
      value: settings?.theme
        ? settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)
        : "N/A",
    },
    { icon: "bx-world", label: "Language", value: settings?.lang ?? "N/A" },
    { icon: "bx-time", label: "Time Zone", value: settings?.timeZone ?? "N/A" },
    {
      icon: "bx-key",
      label: "Login Type",
      value: settings?.loginType ?? "N/A",
    },
    {
      icon: "bx-shield-alt",
      label: "GDPR Consent",
      value: settings?.gdprSettings?.dataProcessingConsent
        ? "Granted"
        : "Not Granted",
    },
    {
      icon: "bx-file",
      label: "Terms of Service",
      value: policies?.tos?.accepted ? "Accepted" : "Not Accepted",
    },
    {
      icon: "bx-envelope",
      label: "Marketing Emails",
      value: policies?.marketing?.accepted ? "Opted In" : "Opted Out",
    },
  ];

  const notificationItems = [
    {
      icon: "bx-envelope",
      label: "Email Notifications",
      value: settings?.notifications?.emailNotifications
        ? "Enabled"
        : "Disabled",
    },
    {
      icon: "bx-mobile",
      label: "In-App Notifications",
      value: settings?.notifications?.inAppNotifications
        ? "Enabled"
        : "Disabled",
    },
    {
      icon: "bx-wrench",
      label: "Maintenance Alerts",
      value: settings?.notifications?.maintenance ? "Enabled" : "Disabled",
    },
    {
      icon: "bx-credit-card",
      label: "Payment Alerts",
      value: settings?.notifications?.payments ? "Enabled" : "Disabled",
    },
    {
      icon: "bx-cog",
      label: "System Notifications",
      value: settings?.notifications?.system ? "Enabled" : "Disabled",
    },
    {
      icon: "bx-megaphone",
      label: "Announcements",
      value: settings?.notifications?.announcements ? "Enabled" : "Disabled",
    },
  ];

  const tabItems: TabItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <i className="bx bx-user" />,
      content: (
        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: "Personal Information" }} />
            <PanelContent>
              <div className="info-list">
                {overviewItems.map((item, i) => (
                  <ListItem
                    key={i}
                    variant="info"
                    icon={item.icon}
                    title={item.label}
                    subtitle={item.value || "N/A"}
                  />
                ))}
              </div>
            </PanelContent>
          </Panel>

          {isOwnProfile &&
            completionData &&
            completionData.missingFields.length > 0 && (
              <Panel>
                <PanelHeader
                  headerTitleComponent={
                    <div className="profile-completion-header">
                      <h4>Profile Completion</h4>
                      <span className="profile-completion-header__badge">
                        {completionData.percent}%
                      </span>
                    </div>
                  }
                />
                <PanelContent>
                  <div className="info-list">
                    {completionData.missingFields.map((field, i) => (
                      <ListItem
                        key={i}
                        variant="generic"
                        icon="bx-error-circle"
                        title={field}
                        subtitle="Missing — add this to complete your profile"
                      />
                    ))}
                  </div>
                  <div className="profile-completion-cta">
                    <Link
                      href={`/profile/${uid}/edit`}
                      className="btn btn-primary btn-sm"
                    >
                      Complete Profile
                    </Link>
                  </div>
                </PanelContent>
              </Panel>
            )}
        </PanelsWrapper>
      ),
    },
    {
      id: "settings",
      label: "Settings",
      icon: <i className="bx bx-cog" />,
      content: (
        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: "Account Settings" }} />
            <PanelContent>
              <div className="info-list">
                {settingsItems.map((item, i) => (
                  <ListItem
                    key={i}
                    variant="info"
                    icon={item.icon}
                    title={item.label}
                    subtitle={item.value || "N/A"}
                  />
                ))}
              </div>
            </PanelContent>
          </Panel>
          <Panel>
            <PanelHeader header={{ title: "Notification Preferences" }} />
            <PanelContent>
              <div className="info-list">
                {notificationItems.map((item, i) => (
                  <ListItem
                    key={i}
                    variant="info"
                    icon={item.icon}
                    title={item.label}
                    subtitle={item.value}
                  />
                ))}
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      ),
    },
  ];

  return (
    <div className="page profile-view">
      <PageHeader title="" subtitle="" withBreadcrumb={true} />

      <div className="employee-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName:
                p?.displayName ||
                `${p?.firstName ?? ""} ${p?.lastName ?? ""}`.trim() ||
                "N/A",
              initials,
              avatar: p?.avatar?.url,
            },
            status: p?.isActive ? "active" : "inactive",
            metaInfo: {
              primary: getPrimaryLabel(userType, roles),
              secondary: p?.location || undefined,
              tertiary:
                roles.length > 0
                  ? roles.map(formatRoleLabel).join(" · ")
                  : undefined,
            },
            tags,
            statistics,
          }}
          primaryAction={{
            label: isOwnProfile ? "Edit Profile" : "Send Message",
            icon: (
              <i className={`bx ${isOwnProfile ? "bx-edit" : "bx-message"}`} />
            ),
            onClick: () =>
              isOwnProfile
                ? router.push(`/profile/${uid}/edit`)
                : console.log("Send message"),
          }}
          secondaryAction={{
            label: "Back",
            icon: <i className="bx bx-arrow-back" />,
            onClick: () => router.back(),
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
};

export default ProfileViewPage;
