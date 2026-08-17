"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useUpdateVendor, useGetVendor } from "@users/vendors/hooks";

export function useVendorAccountEditLogic(cuid: string, uid: string) {
  const router = useRouter();

  const { vendor, isLoading } = useGetVendor(cuid, uid);
  const updateMutation = useUpdateVendor(cuid, uid);
  const [activeSection, setActiveSection] = useState("company");

  const vendorInfo = vendor?.vendorInfo;

  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [initialized, setInitialized] = useState(false);

  if (vendor && !initialized) {
    // baseLocation is stored as { address: string } in the DB; handle both
    // the object form (after a save) and a bare string (legacy or first-time).
    const rawBaseLocation = vendorInfo?.serviceAreas?.baseLocation as
      | string
      | { address?: string }
      | undefined;
    const baseLocationStr =
      typeof rawBaseLocation === "string"
        ? rawBaseLocation
        : rawBaseLocation?.address || "";

    setFormData({
      companyName: vendorInfo?.companyName || "",
      businessType: vendorInfo?.businessType || "",
      yearsInBusiness: vendorInfo?.yearsInBusiness || "",
      registrationNumber: vendorInfo?.registrationNumber || "",
      taxId: vendorInfo?.taxId || "",
      address: {
        fullAddress: vendorInfo?.address?.fullAddress || "",
        street: vendorInfo?.address?.street || "",
        city: vendorInfo?.address?.city || "",
        state: vendorInfo?.address?.state || "",
        country: vendorInfo?.address?.country || "",
        postCode: vendorInfo?.address?.postCode || "",
      },
      contactPerson: {
        name: vendorInfo?.contactPerson?.name || "",
        jobTitle: vendorInfo?.contactPerson?.jobTitle || "",
        email: vendorInfo?.contactPerson?.email || "",
        phone: vendorInfo?.contactPerson?.phone || "",
      },
      insuranceInfo: {
        provider: vendorInfo?.insuranceInfo?.provider || "",
        policyNumber: vendorInfo?.insuranceInfo?.policyNumber || "",
        coverageAmount: vendorInfo?.insuranceInfo?.coverageAmount || "",
      },
      serviceAreas: {
        baseLocation: baseLocationStr,
        maxDistance: vendorInfo?.serviceAreas?.maxDistance || 25,
      },
    });
    setInitialized(true);
  }

  const handleChange = (field: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (
    section: string,
    field: string,
    value: unknown
  ) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...(prev[section] as Record<string, unknown>),
        [field]: value,
      },
    }));
  };

  const handleBack = () => {
    router.back();
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    updateMutation.mutate(formData, {
      onSuccess: () => {
        router.push(`/vendors/${cuid}/${uid}/account`);
      },
    });
  };

  return {
    uid,
    isLoading,
    initialized,
    formData,
    fieldErrors: {} as Record<string, string>,
    activeSection,
    setActiveSection,
    isSaving: updateMutation.isPending,
    handleChange,
    handleNestedChange,
    handleBack,
    handleSave,
  };
}
