"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMediaUpload } from "@hooks/useMediaUpload";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type { MRAvailabilityWindow } from "@interfaces/maintenanceRequest.interface";

import { useMaintenanceForm } from "../hooks";

export const MAX_IMAGES = 8;
export const MAX_IMAGE_SIZE_MB = 15;
export const MAX_VIDEO_SIZE_MB = 150;

interface ServiceRequestNewLogicParams {
  params: Promise<{ cuid: string }>;
}

export function useServiceRequestNewLogic({
  params,
}: ServiceRequestNewLogicParams) {
  const { cuid } = React.use(params);
  const router = useRouter();
  const permissions = useUnifiedPermissions();

  const {
    form,
    handleSubmit,
    isSubmitting,
    requestMedia,
    propertyOptions,
    unitOptions,
    showUnitField,
    isLoadingProperties,
  } = useMaintenanceForm(cuid);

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
    if (permissions.isVendor) {
      router.replace(`/service_requests/${cuid}`);
    }
  }, [cuid, permissions.isVendor, router]);

  const toggleAvailability = (window: MRAvailabilityWindow) => {
    const current = form.values.availability;
    const next = current.includes(window)
      ? current.filter((w) => w !== window)
      : [...current, window];
    form.setFieldValue("availability", next);
  };

  const handleBack = () => router.back();

  const handleFormSubmit = () => {
    handleSubmit(mediaFiles.length ? mediaFiles : undefined);
  };

  const locationComplete = form.values.propertyId !== "";
  const detailsComplete =
    form.values.title.length >= 3 &&
    form.values.description.length >= 10 &&
    !!form.values.category;
  const schedulingComplete =
    form.values.preferredDate !== "" && form.values.availability.length > 0;

  return {
    cuid,
    form,
    isSubmitting,
    propertyOptions,
    unitOptions,
    showUnitField,
    isLoadingProperties,
    imageFiles,
    videoFile,
    imageError,
    videoError,
    previewItems: previewItemsWithStatus,
    locationComplete,
    detailsComplete,
    schedulingComplete,
    attachmentsComplete,
    handleImagesChange,
    handleVideoChange,
    handleMediaChange,
    toggleAvailability,
    handleBack,
    handleFormSubmit,
    setImageError,
    setVideoError,
  };
}
