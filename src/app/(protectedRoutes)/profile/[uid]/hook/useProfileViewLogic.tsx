"use client";

import { TourId } from "@src/tours";
import { useState, use } from "react";
import { useAuth } from "@store/index";
import { useTour } from "@hooks/useTour";
import { useRouter } from "next/navigation";
import { useProfileCompletion } from "@hooks/useProfileCompletion";

import { useGetProfileInfo } from "../../hooks";

export function useProfileViewLogic(params: Promise<{ uid: string }>) {
  const { uid } = use(params);
  const { user } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const isOwnProfile = uid === user?.uid;
  const { isLoading, data } = useGetProfileInfo(user?.client.cuid ?? "", uid);
  const { data: completionData } = useProfileCompletion();

  useTour(TourId.PROFILE, {
    waitForSelector: ".employee-header",
  });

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

  const handlePrimaryAction = () => {
    if (isOwnProfile) {
      router.push(`/profile/${uid}/edit`);
    } else {
      const email = data?.personalInfo?.email;
      if (email) window.location.href = `mailto:${email}`;
    }
  };

  const handleBack = () => router.back();

  return {
    uid,
    isLoading,
    profileData: data,
    completionData,
    isOwnProfile,
    initials,
    tags,
    statistics,
    settings,
    policies,
    roles,
    userType,
    activeTab,
    setActiveTab,
    fullName:
      p?.displayName ||
      `${p?.firstName ?? ""} ${p?.lastName ?? ""}`.trim() ||
      "N/A",
    avatar: p?.avatar?.url,
    isActive: p?.isActive,
    location: p?.location,
    primaryLabel: getPrimaryLabel(userType, roles),
    rolesFormatted:
      roles.length > 0 ? roles.map(formatRoleLabel).join(" · ") : undefined,
    handlePrimaryAction,
    handleBack,
  };
}
