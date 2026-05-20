"use client";

import { useRouter } from "next/navigation";

import { TenantServiceRequestNewView } from "./view";
import { useTenantServiceRequestNewLogic } from "../hooks";

interface TenantNewServiceRequestPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function TenantNewServiceRequestPage({
  params,
}: TenantNewServiceRequestPageProps) {
  const router = useRouter();
  const logic = useTenantServiceRequestNewLogic({ params });

  if (logic.isFormerTenant) {
    router.replace(logic.backUrl);
    return null;
  }

  return (
    <TenantServiceRequestNewView
      form={logic.form}
      isSubmitting={logic.isSubmitting}
      activeLease={logic.activeLease}
      isLeaseLoading={logic.isLeaseLoading}
      previewItems={logic.previewItems}
      imageError={logic.imageError}
      videoError={logic.videoError}
      locationComplete={logic.locationComplete}
      detailsComplete={logic.detailsComplete}
      schedulingComplete={logic.schedulingComplete}
      attachmentsComplete={logic.attachmentsComplete}
      toggleAvailability={logic.toggleAvailability}
      handleImagesChange={logic.handleImagesChange}
      handleVideoChange={logic.handleVideoChange}
      handleMediaChange={logic.handleMediaChange}
      handleFormSubmit={logic.handleFormSubmit}
      setImageError={logic.setImageError}
      setVideoError={logic.setVideoError}
      handleBack={() => router.push(logic.backUrl)}
    />
  );
}
