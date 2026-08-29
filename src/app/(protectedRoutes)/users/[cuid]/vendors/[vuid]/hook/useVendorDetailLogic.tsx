"use client";
import { useState } from "react";
import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useSearchParams, useRouter } from "next/navigation";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import { useGetVendor } from "../../hooks";

export function useVendorDetailLogic(cuid: string, vuid: string) {
  const router = useRouter();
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

  const handleSendMessage = () => {
    const email = vendor?.profile?.email;
    if (email) window.location.href = `mailto:${email}`;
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

  useTour(TourId.VENDOR_DETAIL, { waitForSelector: ".employee-header" });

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
    handleSendMessage,
    handleTabChange,
  };
}
