"use client";

import { useState } from "react";
import { useAuth } from "@store/auth.store";
import { useSearchParams } from "next/navigation";
import { useGetVendor } from "@users/vendors/hooks";
import { useCurrentUser } from "@hooks/useCurrentUser";

export function useVendorAccountLogic(cuid: string, uid: string) {
  const { user } = useAuth();
  useCurrentUser();
  const searchParams = useSearchParams();
  const vuid = user?.vendorInfo?.vuid ?? uid;
  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor === true;

  const tabParam = searchParams.get("tab");
  const defaultTab = tabParam ?? (isPrimaryVendor ? "business-profile" : "preferences");

  const [activeTab, setActiveTab] = useState(defaultTab);

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  return {
    vendor,
    isLoading,
    cuid,
    vuid,
    uid,
    isPrimaryVendor,
    activeTab,
    setActiveTab,
  };
}
