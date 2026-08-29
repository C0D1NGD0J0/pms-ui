"use client";
import { useState } from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useRouter } from "next/navigation";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useDeactivateTenant, useGetClientTenant } from "@users/tenants/hooks";

// Always include lease data — needed by the lease and documents tabs.
// Using a static value keeps the query key stable across tab switches,
// preventing full-page re-fetches when the user changes tabs.
const BASE_INCLUDES = ["lease"];

export function useTenantDetailLogic(cuid: string, uid: string) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const permission = useUnifiedPermissions();
  const { isAdmin } = permission;

  const { tenant, isLoading, isFetching } = useGetClientTenant(
    cuid,
    uid,
    BASE_INCLUDES
  );
  const deactivateTenantMutation = useDeactivateTenant(cuid, uid);

  const handleBack = () => {
    router.back();
  };

  const handleSendMessage = () => {
    const email = tenant?.profile?.email;
    if (email) window.location.href = `mailto:${email}`;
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

  useTour(TourId.TENANT_DETAIL, { waitForSelector: ".employee-header" });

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
