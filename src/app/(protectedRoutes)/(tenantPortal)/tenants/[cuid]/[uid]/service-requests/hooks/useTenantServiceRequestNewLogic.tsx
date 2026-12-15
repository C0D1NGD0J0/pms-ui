"use client";

import { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { useMediaUpload } from "@hooks/useMediaUpload";
import type { MRAvailabilityWindow } from "@interfaces/maintenanceRequest.interface";

import { useTenantMaintenanceForm } from "./useTenantMaintenanceForm";

interface TenantServiceRequestNewLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantServiceRequestNewLogic({
  params,
}: TenantServiceRequestNewLogicParams) {
  const { cuid, uid } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const backUrl = `/tenants/${cuid}/${uid}/service-requests`;
  const isFormerTenant = user?.client?.isFormerTenant ?? false;

  const {
    form,
    handleSubmit,
    isSubmitting,
    requestMedia,
    activeLease,
    isLeaseLoading,
    unitOptions,
    selectedPuid,
    changeUnit,
    isUnitOwner,
  } = useTenantMaintenanceForm(cuid, uid);

  const {
    imageFiles,
    videoFile,
    imageError,
    videoError,
    previewItems,
    mediaFiles,
    attachmentsComplete,
    handleImagesChange,
    handleVideoChange,
    handleMediaChange,
    setImageError,
    setVideoError,
  } = useMediaUpload();

  // previewItems and mediaFiles share the same order (images, then the video)
  const previewItemsWithStatus = previewItems.map((item, index) => ({
    ...item,
    uploadStatus: requestMedia.findByFile(mediaFiles[index])?.status,
  }));

  useEffect(() => {
    if (isFormerTenant) {
      router.replace(backUrl);
    }
  }, [isFormerTenant, router, backUrl]);

  const toggleAvailability = (window: MRAvailabilityWindow) => {
    const current = form.values.availability;
    const next = current.includes(window)
      ? current.filter((w) => w !== window)
      : [...current, window];
    form.setFieldValue("availability", next);
  };

  const locationComplete = !!form.values.propertyId;
  const detailsComplete =
    form.values.title.length >= 3 &&
    form.values.description.length >= 10 &&
    !!form.values.category;
  const schedulingComplete =
    form.values.preferredDate !== "" && form.values.availability.length > 0;

  const handleFormSubmit = () =>
    handleSubmit(mediaFiles.length ? mediaFiles : undefined);

  return {
    uid,
    isFormerTenant,
    backUrl,
    form,
    isSubmitting,
    activeLease,
    isLeaseLoading,
    unitOptions,
    selectedPuid,
    changeUnit,
    isUnitOwner,
    imageFiles,
    videoFile,
    imageError,
    videoError,
    previewItems: previewItemsWithStatus,
    handleImagesChange,
    handleVideoChange,
    handleMediaChange,
    toggleAvailability,
    locationComplete,
    detailsComplete,
    schedulingComplete,
    attachmentsComplete,
    handleFormSubmit,
    setImageError,
    setVideoError,
  };
}
