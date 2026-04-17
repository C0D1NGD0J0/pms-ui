"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { useUpdateVendor, useGetVendor } from "@users/vendors/hooks";

export function useVendorAccountEditLogic(cuid: string, uid: string) {
  const router = useRouter();

  const { vendor, isLoading } = useGetVendor(cuid, uid);
  const updateMutation = useUpdateVendor(cuid, uid);
  const [activeSection, setActiveSection] = useState("company");

  const vendorInfo = vendor?.vendorInfo;

  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (vendor && !initialized) {
      setFormData({
        companyName: vendorInfo?.companyName || "",
        businessType: vendorInfo?.businessType || "",
        yearsInBusiness: vendorInfo?.yearsInBusiness || "",
        registrationNumber: vendorInfo?.registrationNumber || "",
        taxId: vendorInfo?.taxId || "",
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
          baseLocation: vendorInfo?.serviceAreas?.baseLocation || "",
          maxDistance: vendorInfo?.serviceAreas?.maxDistance || 25,
        },
      });
      setInitialized(true);
    }
  }, [vendor, initialized, vendorInfo]);

  const handleChange = (field: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (
    section: string,
    field: string,
    value: unknown,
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
    activeSection,
    setActiveSection,
    isSaving: updateMutation.isPending,
    handleChange,
    handleNestedChange,
    handleBack,
    handleSave,
  };
}
