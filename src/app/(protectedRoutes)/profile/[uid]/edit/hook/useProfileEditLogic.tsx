"use client";

import { useAuth } from "@store/index";
import { useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { userService } from "@services/users";
import { useNotification } from "@hooks/useNotification";
import { usePhoneVerification } from "@hooks/usePhoneVerification";

import { useProfileEditForm } from "../../../hooks/useProfileEditForm";
import { useProfileFormBase } from "../../../hooks/useProfileFormBase";

export function useProfileEditLogic(params: Promise<{ uid: string }>) {
  const { uid } = use(params);
  const router = useRouter();
  const { client } = useAuth();
  const { openNotification } = useNotification();
  const cuid = client?.cuid || "";

  const {
    activeTab,
    profileForm,
    handleNestedChange,
    handleProfilePhotoChange,
    setActiveTab,
    hasTabErrors,
  } = useProfileFormBase();

  const { isDataLoading, profileData, isSubmitting, handleUpdate } =
    useProfileEditForm({
      profileForm,
      uid,
    });

  const phoneVerification = usePhoneVerification({
    cuid,
    onVerified: () => {
      // Refetch will happen automatically via query invalidation
    },
  });

  const handleVerifyPhone = useCallback(() => {
    const phone = profileForm.values.personalInfo?.phoneNumber;
    if (phone) {
      phoneVerification.sendOTP(phone as string);
    }
  }, [profileForm.values.personalInfo?.phoneNumber, phoneVerification]);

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

  const handleBack = () => {
    router.back();
  };

  return {
    uid,
    activeTab,
    profileForm,
    profileData,
    handleNestedChange,
    handleProfilePhotoChange,
    setActiveTab,
    hasTabErrors,
    isDataLoading,
    isSubmitting,
    handleUpdate,
    handleBack,
    phoneVerification: profileData?.settings?.phoneVerification,
    onVerifyPhone: handleVerifyPhone,
    isVerificationSending: phoneVerification.isSending,
    smsConsented: profileData?.settings?.smsConsent?.consented || false,
    onSMSConsentChange: handleSMSConsentChange,
    phoneVerificationModal: phoneVerification,
  };
}
