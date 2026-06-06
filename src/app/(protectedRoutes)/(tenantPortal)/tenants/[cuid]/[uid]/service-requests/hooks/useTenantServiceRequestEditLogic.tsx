"use client";

import { use } from "react";
import { useViewTransitionRouter } from "@hooks/index";
import { useMediaUpload } from "@hooks/useMediaUpload";
import type { MRAvailabilityWindow } from "@interfaces/maintenanceRequest.interface";

import { useTenantMaintenanceEditForm } from "./useTenantMaintenanceEditForm";

interface TenantServiceRequestEditLogicParams {
  params: Promise<{ cuid: string; uid: string; mruid: string }>;
}

export function useTenantServiceRequestEditLogic({
  params,
}: TenantServiceRequestEditLogicParams) {
  const { cuid, uid, mruid } = use(params);
  const router = useViewTransitionRouter();
  const backUrl = `/tenants/${cuid}/${uid}/service-requests/${mruid}`;

  const {
    form,
    handleSubmit,
    isSubmitting,
    isLimitedEdit,
    activeLease,
    isLeaseLoading,
    existingMedia,
    removeMediaItem,
  } = useTenantMaintenanceEditForm(cuid, uid, mruid);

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

  const handleFormSubmit = () =>
    handleSubmit(mediaFiles.length ? mediaFiles : undefined);

  return {
    uid,
    mruid,
    backUrl,
    form,
    isSubmitting,
    isLimitedEdit,
    activeLease,
    isLeaseLoading,
    existingMedia,
    removeMediaItem,
    imageFiles,
    videoFile,
    imageError,
    videoError,
    previewItems,
    handleImagesChange,
    handleVideoChange,
    handleMediaChange,
    toggleAvailability,
    locationComplete,
    detailsComplete,
    schedulingComplete,
    attachmentsComplete: attachmentsCompleteWithExisting,
    handleFormSubmit,
    setImageError,
    setVideoError,
    handleBack: () => router.push(backUrl),
  };
}
