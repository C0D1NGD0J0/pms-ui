"use client";

import { useGetVendor } from "@users/vendors/hooks";

export function useVendorJobsLogic(cuid: string, uid: string) {

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  return {
    vendor,
    isLoading,
  };
}
