"use client";
import { TenantProfileView } from "./view";
import { useTenantProfileLogic } from "./hooks";

interface TenantProfilePageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function TenantProfilePage({ params }: TenantProfilePageProps) {
  const logic = useTenantProfileLogic({ params });

  return (
    <TenantProfileView
      uid={logic.uid}
      tenant={logic.tenant}
      isLoading={logic.isLoading}
      activeTab={logic.activeTab}
      setActiveTab={logic.setActiveTab}
      handleEditProfile={logic.handleEditProfile}
      handleBack={logic.handleBack}
    />
  );
}
