"use client";

import { useAuth } from "@src/store";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { withClientAccess } from "@hooks/permissionHOCs";
import { TabContainer } from "@components/Tab/components";
import { UserProfileHeader } from "@components/UserManagement";
import { useProfileCompletion } from "@hooks/useProfileCompletion";

import { useGetProfileInfo } from "../hooks";
import { ProfileSettingsTab, OverviewTab } from "./components/tabs";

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

  const tabItems: TabItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <i className="bx bx-user" />,
      content: (
        <OverviewTab
          profileData={data}
          completionData={completionData}
          uid={uid}
          isOwnProfile={isOwnProfile}
        />
      ),
    },
    {
      id: "settings",
      label: "Settings",
      icon: <i className="bx bx-cog" />,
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
            isVisible: true,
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
            isVisible: true,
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

export default withClientAccess(ProfileViewPage);
