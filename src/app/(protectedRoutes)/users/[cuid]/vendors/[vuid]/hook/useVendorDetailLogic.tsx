"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useViewTransitionRouter } from "@hooks/index";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import { useGetVendor } from "../../hooks";

export function useVendorDetailLogic(cuid: string, vuid: string) {
  const router = useViewTransitionRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState("overview");
  const isTeamMember = searchParams.get("isTeamMember") === "true";
  const { vendor, isLoading, error } = useGetVendor(cuid, vuid, isTeamMember);
  const { isManagerOrAbove, currentUser } = useUnifiedPermissions();

  const canEditVendor: boolean =
    isManagerOrAbove ||
    (currentUser?.uid === vendor?.profile?.uid &&
      !!vendor?.vendorInfo?.isPrimaryVendor);

  const handleBack = () => {
    router.back();
  };

  const handleEdit = () => {
    router.push(`/users/${cuid}/user-edit/${vuid}?type=vendor`);
  };

  const handleCreateWorkOrder = () => {
    // Work order creation requires the maintenance request feature (not yet built)
  };

  const handleSendMessage = () => {
    // Messaging requires a messaging system (not yet built)
  };

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };

  const breadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Users", href: "#" },
    { title: "Vendors", href: `/users/${cuid}/vendors` },
    { title: vendor?.profile?.fullName || "Vendor Details" },
  ];

  const errorBreadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Users", href: "#" },
    { title: "Vendors", href: `/users/${cuid}/vendors` },
    { title: "Vendor Details" },
  ];

  return {
    vendor,
    isLoading,
    error,
    activeTab,
    canEditVendor,
    breadcrumbItems,
    errorBreadcrumbItems,
    cuid,
    vuid,
    handleBack,
    handleEdit,
    handleCreateWorkOrder,
    handleSendMessage,
    handleTabChange,
  };
}
