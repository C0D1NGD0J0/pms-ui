"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { useMediaUpload } from "@hooks/useMediaUpload";
import type { MRAvailabilityWindow } from "@interfaces/maintenanceRequest.interface";

import { useMaintenanceEditForm } from "../../../hooks/useMaintenanceEditForm";

interface ServiceRequestEditLogicParams {
  params: Promise<{ cuid: string; mruid: string }>;
}

export function useServiceRequestEditLogic({
  params,
}: ServiceRequestEditLogicParams) {
  const { cuid, mruid } = use(params);
  const router = useRouter();
  const backUrl = `/service_requests/${cuid}/${mruid}`;

  const {
    form,
    handleSubmit,
    isSubmitting,
    requestMedia,
    isLoading,
    isLimitedEdit,
    propertyAddress,
    existingMedia,
    removeMediaItem,
  } = useMaintenanceEditForm(cuid, mruid);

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
  const attachmentsCompleteWithExisting =
    attachmentsComplete || existingMedia.length > 0;

  return {
    cuid,
    mruid,
    backUrl,
    form,
    isSubmitting,
    isLoading,
    isLimitedEdit,
    propertyAddress,
    existingMedia,
    removeMediaItem,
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
    attachmentsComplete: attachmentsCompleteWithExisting,
    handleFormSubmit: () =>
      handleSubmit(mediaFiles.length ? mediaFiles : undefined),
    setImageError,
    setVideoError,
    handleBack: () => router.push(backUrl),
  };
}
