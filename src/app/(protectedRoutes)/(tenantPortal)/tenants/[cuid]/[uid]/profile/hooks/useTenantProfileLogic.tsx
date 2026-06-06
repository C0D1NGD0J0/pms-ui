"use client";

import { useState, use } from "react";
import { useViewTransitionRouter } from "@hooks/index";
import { useGetClientTenant } from "@users/tenants/hooks";

interface TenantProfileLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantProfileLogic({ params }: TenantProfileLogicParams) {
  const { cuid, uid } = use(params);
  const router = useViewTransitionRouter();
  const [activeTab, setActiveTab] = useState("overview");

  const { tenant, isLoading } = useGetClientTenant(cuid, uid, ["all"]);

  const handleEditProfile = () =>
    router.push(`/tenants/${cuid}/${uid}/profile/edit`);
  const handleBack = () => router.back();

  return {
    uid,
    tenant,
    isLoading,
    activeTab,
    setActiveTab,
    handleEditProfile,
    handleBack,
  };
}
