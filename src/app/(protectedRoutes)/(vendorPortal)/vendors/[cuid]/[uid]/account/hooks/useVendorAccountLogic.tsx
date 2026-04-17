"use client";

import { useState } from "react";
import { useAuth } from "@store/auth.store";
import { useGetVendor } from "@users/vendors/hooks";
import { useCurrentUser } from "@hooks/useCurrentUser";

export function useVendorAccountLogic(cuid: string, uid: string) {
  const { user } = useAuth();
  useCurrentUser();
  const vuid = user?.vendorInfo?.vuid ?? uid;
  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor === true;

  const [activeTab, setActiveTab] = useState(
    isPrimaryVendor ? "business-profile" : "preferences",
  );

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
