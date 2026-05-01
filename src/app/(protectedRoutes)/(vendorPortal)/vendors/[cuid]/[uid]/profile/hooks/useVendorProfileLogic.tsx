"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { useGetVendor } from "@users/vendors/hooks";
import { useProfileCompletion } from "@hooks/useProfileCompletion";

export function useVendorProfileLogic(cuid: string, uid: string) {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  const { vendor, isLoading } = useGetVendor(cuid, uid);
  const { data: completionData } = useProfileCompletion();

  const profile = vendor?.profile;
  const vendorInfo = vendor?.vendorInfo;

  const fullName =
    profile?.fullName ||
    `${profile?.firstName ?? ""} ${profile?.lastName ?? ""}`.trim() ||
    "N/A";

  const initials =
    `${profile?.firstName?.[0] ?? ""}${profile?.lastName?.[0] ?? ""}`.toUpperCase() ||
    "?";

  const tags = [
    {
      type: "employment" as const,
      label: "Vendor",
      icon: "bx bx-user-check",
    },
    ...(vendorInfo?.businessType
      ? [
          {
            type: "employment" as const,
            label: vendorInfo.businessType,
            icon: "bx bx-briefcase",
          },
        ]
      : []),
  ];

  const statistics: Record<string, string | number> = {
    "Completed Jobs": vendorInfo?.stats?.completedJobs ?? 0,
    "Active Jobs": vendorInfo?.stats?.activeJobs ?? 0,
    Rating: vendorInfo?.stats?.rating
      ? `${vendorInfo.stats.rating} / 5`
      : "N/A",
    "On-Time Rate": vendorInfo?.stats?.onTimeRate || "N/A",
  };

  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor === true;
  const showRating = vendorInfo?.stats?.rating
    ? {
        rating: Number(vendorInfo.stats.rating),
        reviewCount: vendorInfo.stats.completedJobs ?? 0,
      }
    : undefined;

  const handleEditProfile = () =>
    router.push(`/vendors/${cuid}/${uid}/account/edit`);

  return {
    vendor,
    isLoading,
    profile,
    vendorInfo,
    fullName,
    initials,
    tags,
    statistics,
    isPrimaryVendor,
    showRating,
    completionData,
    activeTab,
    setActiveTab,
    handleEditProfile,
  };
}
