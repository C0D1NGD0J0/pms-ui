"use client";

import { TenantProfileEditView } from "./view";
import { useTenantProfileEditLogic } from "../hooks";

interface TenantProfileEditPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

export default function TenantProfileEditPage({
  params,
}: TenantProfileEditPageProps) {
  const logic = useTenantProfileEditLogic({ params });

  return (
    <TenantProfileEditView
      isDataLoading={logic.isDataLoading}
      isSubmitting={logic.isSubmitting}
      handleUpdate={logic.handleUpdate}
      activeTab={logic.activeTab}
      setActiveTab={logic.setActiveTab}
      accordionItems={logic.accordionItems}
      handleBack={logic.handleBack}
    />
  );
}
