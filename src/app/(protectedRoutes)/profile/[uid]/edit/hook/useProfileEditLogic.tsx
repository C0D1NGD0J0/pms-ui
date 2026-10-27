"use client";

import { useAuth } from "@store/index";
import { useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { usePhoneVerification } from "@hooks/usePhoneVerification";

import { useProfileEditForm } from "../../../hooks/useProfileEditForm";
import { useProfileFormBase } from "../../../hooks/useProfileFormBase";

export function useProfileEditLogic(params: Promise<{ uid: string }>) {
  const { uid } = use(params);
  const router = useRouter();
  const { client, user } = useAuth();
  const cuid = client?.cuid || "";

  const {
    activeTab,
    profileForm,
    handleNestedChange,
    handleProfilePhotoChange,
    setActiveTab,
    hasTabErrors,
    getSectionIssues,
  } = useProfileFormBase();

  const {
    isDataLoading,
    profileData,
    isSubmitting,
    handleUpdate,
    emailChangeBanner,
    avatarUploadStatus,
  } = useProfileEditForm({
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
    getSectionIssues,
    isDataLoading,
    isSubmitting,
    handleUpdate,
    handleBack,
    phoneVerification: profileData?.settings?.phoneVerification,
    onVerifyPhone: handleVerifyPhone,
    isVerificationSending: phoneVerification.isSending,
    isOwnProfile: !!user?.uid && user.uid === uid,
    phoneVerificationModal: phoneVerification,
    emailChangeBanner,
    avatarUploadStatus,
  };
}
