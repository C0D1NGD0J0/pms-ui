"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import type { MediaItem } from "@components/ImageGallery";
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

  const { form, handleSubmit, isSubmitting, isLoading, propertyAddress } =
    useMaintenanceEditForm(cuid, mruid);

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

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

  // Revoke object URLs when the file selection changes or the component unmounts
  // to prevent memory leaks.
  useEffect(() => {
    return () => {
      previewItems.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [previewItems]);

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

  const locationComplete = !!form.values.propertyId;
  const detailsComplete =
    form.values.title.length >= 3 &&
    form.values.description.length >= 10 &&
    !!form.values.category;
  const schedulingComplete =
    form.values.preferredDate !== "" && form.values.availability.length > 0;
  const attachmentsComplete = imageFiles.length > 0 || videoFile !== null;

  return {
    cuid,
    mruid,
    backUrl,
    form,
    isSubmitting,
    isLoading,
    propertyAddress,
    imageFiles,
    videoFile,
    imageError,
    videoError,
    previewItems,
    handleImagesChange,
    handleVideoChange,
    toggleAvailability,
    locationComplete,
    detailsComplete,
    schedulingComplete,
    attachmentsComplete,
    handleFormSubmit: handleSubmit,
    setImageError,
    setVideoError,
    handleBack: () => router.push(backUrl),
  };
}
