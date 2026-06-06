"use client";

import { use } from "react";
import { useViewTransitionRouter } from "@hooks/index";

import { useProfileEditForm } from "../../../hooks/useProfileEditForm";
import { useProfileFormBase } from "../../../hooks/useProfileFormBase";

export function useProfileEditLogic(params: Promise<{ uid: string }>) {
  const { uid } = use(params);
  const router = useViewTransitionRouter();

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
  };
}
