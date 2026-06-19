"use client";

import { useState, useCallback } from "react";
import { useAuth } from "@store/auth.store";
import { useRouter } from "next/navigation";
import { userService } from "@services/users";
import { useNotification } from "@hooks/useNotification";
import { useGetProfileInfo } from "@app/(protectedRoutes)/profile/hooks";

export function useVendorProfileLogic(cuid: string, uid: string) {
  const router = useRouter();
  const { user } = useAuth();
  const { openNotification } = useNotification();
  const [activeTab, setActiveTab] = useState("personal-info");

  // Use the logged-in user's own uid — the URL [uid] is the vendor entity vuid,
  // not the personal user id, so passing it to profile_details causes a 403.
  const { data, isLoading } = useGetProfileInfo(cuid, user?.uid);
  // Map profile API shape → vendor shape expected by the view
  const vendor = data ? { profile: data.personalInfo } : null;

  const isPhoneVerified =
    data?.settings?.phoneVerification?.isVerified || false;
  const smsConsented = data?.settings?.smsConsent?.consented || false;

  const handleSMSConsentChange = useCallback(
    async (consented: boolean) => {
      if (!cuid) return;
      try {
        await userService.updateSMSConsent(cuid, consented);
        openNotification(
          "success",
          consented ? "SMS Enabled" : "SMS Disabled",
          consented
            ? "You will now receive SMS notifications."
            : "SMS notifications have been turned off."
        );
      } catch (error: unknown) {
        const err = error as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        openNotification(
          "error",
          "Update Failed",
          err?.response?.data?.message ||
            err?.message ||
            "Could not update SMS consent."
        );
      }
    },
    [cuid, openNotification]
  );

  const handleEditProfile = () =>
    router.push(`/vendors/${cuid}/${uid}/profile/edit`);

  return {
    vendor,
    isLoading,
    activeTab,
    setActiveTab,
    handleEditProfile,
    isPhoneVerified,
    smsConsented,
    handleSMSConsentChange,
  };
}
