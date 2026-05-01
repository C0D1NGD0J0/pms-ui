"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { MediaItem } from "@components/ImageGallery";
import { useEffect, useState, useMemo, use } from "react";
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

  const { form, handleSubmit, isSubmitting, activeLease, isLeaseLoading } =
    useTenantMaintenanceForm(cuid, uid);

  useEffect(() => {
    if (isFormerTenant) {
      router.replace(backUrl);
    }
  }, [isFormerTenant, router, backUrl]);

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  const previewItems = useMemo<MediaItem[]>(() => {
    const imageUrls = imageFiles.map((f) => URL.createObjectURL(f));
    const videoUrl = videoFile ? URL.createObjectURL(videoFile) : null;

    const images = imageFiles.map((f, i) => ({
      url: imageUrls[i],
      type: "image" as const,
      filename: f.name,
    }));
    const video =
      videoFile && videoUrl
        ? [{ url: videoUrl, type: "video" as const, filename: videoFile.name }]
        : [];

    return [...images, ...video];
  }, [imageFiles, videoFile]);

  useEffect(() => {
    const urls = previewItems.map((item) => item.url);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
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

  const mediaFiles = [...imageFiles, ...(videoFile ? [videoFile] : [])];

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
    handleFormSubmit,
    setImageError,
    setVideoError,
  };
}
