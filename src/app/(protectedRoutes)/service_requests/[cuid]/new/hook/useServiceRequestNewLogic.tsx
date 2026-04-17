"use client";

import { useRouter } from "next/navigation";
import { MediaItem } from "@components/ImageGallery";
import React, { useEffect, useState, useMemo } from "react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { MRAvailabilityWindow } from "@interfaces/maintenanceRequest.interface";

import { useMaintenanceForm } from "../../hooks";

const MAX_IMAGES = 8;
const MAX_IMAGE_SIZE_MB = 15;
const MAX_VIDEO_SIZE_MB = 150;

export { MAX_IMAGES, MAX_IMAGE_SIZE_MB, MAX_VIDEO_SIZE_MB };

interface ServiceRequestNewLogicParams {
  params: Promise<{ cuid: string }>;
}

export function useServiceRequestNewLogic({ params }: ServiceRequestNewLogicParams) {
  const { cuid } = React.use(params);
  const router = useRouter();
  const permissions = useUnifiedPermissions();

  const {
    form,
    handleSubmit,
    isSubmitting,
    propertyOptions,
    unitOptions,
    showUnitField,
    isLoadingProperties,
  } = useMaintenanceForm(cuid);

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    if (permissions.isVendor) {
      router.replace(`/service_requests/${cuid}`);
    }
  }, [cuid, permissions.isVendor, router]);

  useEffect(() => {
    return () => {
      imageFiles.forEach((f) => URL.revokeObjectURL(URL.createObjectURL(f)));
      if (videoFile) URL.revokeObjectURL(URL.createObjectURL(videoFile));
    };
  }, []);  

  const previewItems = useMemo<MediaItem[]>(() => {
    const images = imageFiles.map((f) => ({
      url: URL.createObjectURL(f),
      type: "image" as const,
      filename: f.name,
    }));
    const video = videoFile
      ? [
          {
            url: URL.createObjectURL(videoFile),
            type: "video" as const,
            filename: videoFile.name,
          },
        ]
      : [];
    return [...images, ...video];
  }, [imageFiles, videoFile]);

  const handleImagesChange = (files: File | File[] | null) => {
    setImageError(null);
    setImageFiles(Array.isArray(files) ? files : files ? [files] : []);
  };

  const handleVideoChange = (file: File | File[] | null) => {
    setVideoError(null);
    setVideoFile(file instanceof File ? file : null);
  };

  const toggleAvailability = (window: MRAvailabilityWindow) => {
    const current = form.values.availability;
    const next = current.includes(window)
      ? current.filter((w) => w !== window)
      : [...current, window];
    form.setFieldValue("availability", next);
  };

  const handleBack = () => router.back();

  const handleFormSubmit = () => {
    handleSubmit([...imageFiles, ...(videoFile ? [videoFile] : [])]);
  };

  const locationComplete = form.values.propertyId !== "";
  const detailsComplete =
    form.values.title.length >= 3 &&
    form.values.description.length >= 10 &&
    !!form.values.category;
  const schedulingComplete =
    form.values.preferredDate !== "" && form.values.availability.length > 0;
  const attachmentsComplete = imageFiles.length > 0 || videoFile !== null;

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
    previewItems,
    locationComplete,
    detailsComplete,
    schedulingComplete,
    attachmentsComplete,
    handleImagesChange,
    handleVideoChange,
    toggleAvailability,
    handleBack,
    handleFormSubmit,
    setImageError,
    setVideoError,
  };
}
