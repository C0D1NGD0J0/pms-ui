"use client";

import { useState } from "react";
import { useAuth } from "@store/auth.store";
import { useGetVendor } from "@users/vendors/hooks";

import { useVendorPayoutActions } from "./useVendorPayoutActions";

export function useVendorDashboardLogic(cuid: string, uid: string) {
  const { user } = useAuth();
  const vuid = user?.vendorInfo?.vuid ?? uid;

  const showPayoutBanner =
    user?.client?.vendorPayoutMode === "express" &&
    user?.vendorInfo?.isPrimaryVendor === true &&
    !user?.vendorInfo?.payoutAccount?.isSetup;

  const [showSetupModal, setShowSetupModal] = useState(false);

  const { vendor, isLoading } = useGetVendor(cuid, vuid);

  const { initiateOnboarding, isInitiating } = useVendorPayoutActions({
    cuid,
    vuid,
    uid,
  });

  const stats = vendor?.vendorInfo?.stats;
  const info = vendor?.vendorInfo;
  const companyName =
    info?.companyName || vendor?.profile?.fullName || "Vendor";

  const businessInfoItems = info
    ? [
        {
          icon: "bx-briefcase",
          label: "Business Type",
          value: info.businessType ?? "N/A",
        },
        {
          icon: "bx-history",
          label: "Years in Business",
          value: String(info.yearsInBusiness ?? "N/A"),
        },
        {
          icon: "bx-id-card",
          label: "Registration #",
          value: info.registrationNumber ?? "N/A",
        },
        {
          icon: "bx-check-circle",
          label: "Completed Jobs",
          value: String(stats?.completedJobs ?? 0),
        },
        {
          icon: "bx-loader-circle",
          label: "Active Jobs",
          value: String(stats?.activeJobs ?? 0),
        },
        {
          icon: "bx-time",
          label: "Response Time",
          value: stats?.responseTime ?? "N/A",
        },
      ]
    : [];

  const firstName = user?.profile?.firstName || "Vendor";

  return {
    vendor,
    isLoading,
    stats,
    info,
    companyName,
    firstName,
    businessInfoItems,
    showPayoutBanner,
    showSetupModal,
    setShowSetupModal,
    initiateOnboarding,
    isInitiating,
  };
}
