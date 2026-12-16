"use client";

import { useRouter } from "next/navigation";
import { withTenantAccess } from "@hooks/permissionHOCs";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import { TenantServiceRequestNewView } from "./view";
import { useTenantServiceRequestNewLogic } from "../hooks";

interface TenantNewServiceRequestPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function TenantNewServiceRequestPage({
  params,
}: TenantNewServiceRequestPageProps) {
  const router = useRouter();
  const { isPendingDeactivation } = useUnifiedPermissions();
  const logic = useTenantServiceRequestNewLogic({ params });

  if (logic.isFormerTenant || isPendingDeactivation) {
    router.replace(logic.backUrl);
    return null;
  }

  return (
    <TenantServiceRequestNewView
      form={logic.form}
      isSubmitting={logic.isSubmitting}
      activeLease={logic.activeLease}
      isLeaseLoading={logic.isLeaseLoading}
      unitOptions={logic.unitOptions}
      selectedPuid={logic.selectedPuid}
      changeUnit={logic.changeUnit}
      isUnitOwner={logic.isUnitOwner}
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
    />
  );
}

export default withTenantAccess(TenantNewServiceRequestPage, {
  feature: "maintenanceRequestService",
  allowOwner: true,
});
