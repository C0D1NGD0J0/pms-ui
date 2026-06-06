"use client";
import { useState } from "react";
import { useViewTransitionRouter } from "@hooks/index";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useDeactivateTenant, useGetClientTenant } from "@users/tenants/hooks";

const getIncludeParamsForTab = (tabId: string): string[] => {
  switch (tabId) {
    case "overview":
      return [];
    case "lease":
      return ["lease"];
    case "payments":
      return ["payments"];
    case "maintenance":
      return ["maintenance"];
    case "documents":
      return ["lease"];
    case "contact":
      return [];
    default:
      return ["all"];
  }
};

export function useTenantDetailLogic(cuid: string, uid: string) {
  const router = useViewTransitionRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const permission = useUnifiedPermissions();
  const { isAdmin } = permission;

  const includeParams = getIncludeParamsForTab(activeTab);
  const { tenant, isLoading, isFetching } = useGetClientTenant(
    cuid,
    uid,
    includeParams
  );
  const deactivateTenantMutation = useDeactivateTenant(cuid, uid);

  const handleBack = () => {
    router.back();
  };

  const handleSendMessage = () => {
    // Not implemented
  };

  const handleViewPayments = () => {
    setActiveTab("payments");
  };

  const handleDeactivateClick = () => {
    setShowDeactivateModal(true);
  };

  const handleConfirmDeactivate = async () => {
    try {
      await deactivateTenantMutation.mutateAsync();
      setShowDeactivateModal(false);
      router.push(`/users/${cuid}/tenants`);
    } catch {
      setShowDeactivateModal(false);
    }
  };

  const handleCancelDeactivate = () => {
    setShowDeactivateModal(false);
  };

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };

  const handleSendInvite = () => {
    router.push(
      `/users/${cuid}/add-users?email=${encodeURIComponent(tenant?.profile?.email || "")}&role=tenant&firstName=${encodeURIComponent(tenant?.profile?.firstName || "")}&lastName=${encodeURIComponent(tenant?.profile?.lastName || "")}`
    );
  };

  const breadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Users", href: "#" },
    { title: "Tenants", href: `/users/${cuid}/tenants` },
    { title: tenant?.profile?.fullName || "Tenant Details" },
  ];

  const errorBreadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Users", href: "#" },
    { title: "Tenants", href: `/users/${cuid}/tenants` },
    { title: "Tenant Details" },
  ];

  return {
    tenant,
    isLoading,
    isFetching,
    activeTab,
    showDeactivateModal,
    permission,
    isAdmin,
    deactivateTenantMutation,
    breadcrumbItems,
    errorBreadcrumbItems,
    cuid,
    uid,
    handleBack,
    handleSendMessage,
    handleViewPayments,
    handleDeactivateClick,
    handleConfirmDeactivate,
    handleCancelDeactivate,
    handleTabChange,
    handleSendInvite,
  };
}
