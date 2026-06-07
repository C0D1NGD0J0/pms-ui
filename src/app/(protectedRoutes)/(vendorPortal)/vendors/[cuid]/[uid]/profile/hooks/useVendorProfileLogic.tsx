"use client";

import { useState } from "react";
import { useAuth } from "@store/auth.store";
import { useViewTransitionRouter } from "@hooks/index";
import { useGetProfileInfo } from "@app/(protectedRoutes)/profile/hooks";

export function useVendorProfileLogic(cuid: string, uid: string) {
  const router = useViewTransitionRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("personal-info");

  // Use the logged-in user's own uid — the URL [uid] is the vendor entity vuid,
  // not the personal user id, so passing it to profile_details causes a 403.
  const { data, isLoading } = useGetProfileInfo(cuid, user?.uid);
  // Map profile API shape → vendor shape expected by the view
  const vendor = data ? { profile: data.personalInfo } : null;

  const handleEditProfile = () =>
    router.push(`/vendors/${cuid}/${uid}/profile/edit`);

  return {
    vendor,
    isLoading,
    activeTab,
    setActiveTab,
    handleEditProfile,
  };
}
