"use client";

import { useRouter } from "next/navigation";

import { TenantServiceRequestNewView } from "../../new/view";
import { useTenantServiceRequestEditLogic } from "../../hooks";

interface TenantEditServiceRequestPageProps {
  params: Promise<{ cuid: string; uid: string; mruid: string }>;
}

export default function TenantEditServiceRequestPage({
  params,
}: TenantEditServiceRequestPageProps) {
  const router = useRouter();
  const logic = useTenantServiceRequestEditLogic({ params });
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
      mode="edit"
      isLimitedEdit={logic.isLimitedEdit}
      existingMedia={logic.existingMedia}
      removeMediaItem={logic.removeMediaItem}
    />
  );
}
