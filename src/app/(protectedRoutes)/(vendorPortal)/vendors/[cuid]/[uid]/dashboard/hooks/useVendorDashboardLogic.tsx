"use client";

import { useState, useMemo } from "react";
import { useAuth } from "@store/auth.store";
import { useQuery } from "@tanstack/react-query";
import { useGetVendor } from "@users/vendors/hooks";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";

import { useVendorPayoutActions } from "./useVendorPayoutActions";

// Static placeholder messages until in-app messaging is implemented
const STATIC_MESSAGES = [
  {
    id: "1",
    sender: "Property Manager",
    avatar: "PM",
    preview: "Hi, just checking in on the dishwasher repair — any update on parts arrival?",
    timestamp: "2 hours ago",
    unread: true,
  },
  {
    id: "2",
    sender: "ACME Admin",
    avatar: "AA",
    preview: "Your invoice for job QZEVS5K8WYLK has been approved and payment is processing.",
    timestamp: "1 day ago",
    unread: false,
  },
  {
    id: "3",
    sender: "Property Manager",
    avatar: "PM",
    preview: "Great work on the 1st request! The tenant left positive feedback.",
    timestamp: "1 month ago",
    unread: false,
  },
];

export function useVendorDashboardLogic(cuid: string, uid: string) {
  const { user } = useAuth();
  const vuid = user?.vendorInfo?.vuid ?? uid;

  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor ?? true;
  const techSub = user?.sub;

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

  // Team member: fetch only jobs assigned to this technician
  const { data: myJobsData, isLoading: myJobsLoading } = useQuery({
    enabled: !isPrimaryVendor && !!cuid && !!techSub,
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, {
      assignedTechnicianSub: techSub,
    }),
    queryFn: () =>
      maintenanceService.listRequests(cuid, {
        assignedTechnicianSub: techSub,
        limit: 100,
      }),
  });

  // Team member: fetch completed jobs (invoices submitted by this technician)
  const { data: myInvoicesData } = useQuery({
    enabled: !isPrimaryVendor && !!cuid && !!techSub,
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, {
      assignedTechnicianSub: techSub,
      status: "completed",
    }),
    queryFn: () =>
      maintenanceService.listRequests(cuid, {
        assignedTechnicianSub: techSub,
        status: "completed",
        limit: 20,
      }),
  });

  const myInvoices = useMemo(
    () => myInvoicesData?.data?.items ?? [],
    [myInvoicesData]
  );

  const myJobs = useMemo(
    () => myJobsData?.data?.items ?? [],
    [myJobsData]
  );

  const myActiveJobs = useMemo(
    () =>
      myJobs.filter((j) =>
        ["assigned", "in_progress", "awaiting_invoice"].includes(j.status)
      ).length,
    [myJobs]
  );

  const myCompletedJobs = useMemo(
    () => myJobs.filter((j) => j.status === "completed").length,
    [myJobs]
  );

  const recentAssignments = useMemo(() => myJobs.slice(0, 5), [myJobs]);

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

  const firstName = user?.fullname?.split(" ")[0] || user?.displayName || "Vendor";

  return {
    vendor,
    isLoading: isPrimaryVendor ? isLoading : myJobsLoading,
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
    isPrimaryVendor,
    myActiveJobs,
    myCompletedJobs,
    recentAssignments,
    myInvoices,
    messages: STATIC_MESSAGES,
  };
}
