"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import {
  useGetStaffMaintenanceRequests,
  useGetEmployeeInfo,
} from "../../hooks/employeeHooks";

export function useStaffDetailLogic(cuid: string, uid: string) {
  const router = useRouter();
  const permission = useUnifiedPermissions();
  const [activeTab, setActiveTab] = useState("overview");

  const { employee, isLoading, error } = useGetEmployeeInfo(cuid, uid);
  const { items: maintenanceItems, isLoading: maintenanceLoading } =
    useGetStaffMaintenanceRequests(cuid, uid);

  const isResourceOwner = permission.isOwner("uid", employee?.profile.uid);

  const handleBack = () => {
    router.back();
  };

  const handleSendMessage = () => {
    console.log("Send message to employee");
  };

  const handleViewSchedule = () => {
    console.log("View employee schedule");
  };

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };

  const breadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Users", href: "#" },
    { title: "Staff", href: `/users/${cuid}/staff` },
    { title: employee?.profile?.fullName || "Employee Details" },
  ];

  const errorBreadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Users", href: "#" },
    { title: "Staff", href: `/users/${cuid}/staff` },
    { title: "Employee Details" },
  ];

  return {
    employee,
    isLoading,
    error,
    activeTab,
    isResourceOwner,
    maintenanceItems,
    maintenanceLoading,
    breadcrumbItems,
    errorBreadcrumbItems,
    cuid,
    uid,
    handleBack,
    handleSendMessage,
    handleViewSchedule,
    handleTabChange,
  };
}
