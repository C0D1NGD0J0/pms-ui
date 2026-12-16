"use client";

import { useRouter } from "next/navigation";
import { withTenantAccess } from "@hooks/permissionHOCs";

import { TenantServiceRequestNewView } from "../../new/view";
import { useTenantServiceRequestEditLogic } from "../../hooks";

interface TenantEditServiceRequestPageProps {
  params: Promise<{ cuid: string; uid: string; mruid: string }>;
}

function TenantEditServiceRequestPage({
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
      handleMediaChange={logic.handleMediaChange}
      handleFormSubmit={logic.handleFormSubmit}
      setImageError={logic.setImageError}
      handleBack={() => router.push(logic.backUrl)}
      mode="edit"
      isLimitedEdit={logic.isLimitedEdit}
      existingMedia={logic.existingMedia}
      removeMediaItem={logic.removeMediaItem}
    />
  );
}

export default withTenantAccess(TenantEditServiceRequestPage, {
  feature: "maintenanceRequestService",
  allowOwner: true,
});
