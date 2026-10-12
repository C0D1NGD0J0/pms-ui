"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { vendorService } from "@src/services";
import { useGetVendor } from "@users/vendors/hooks";
import { VENDOR_QUERY_KEYS } from "@utils/constants";
import { APIErrorHandler } from "@utils/errorHandler";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export function useVendorAccountEditLogic(cuid: string, uid: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { message, openNotification } = useNotification();

  const { vendor, isLoading } = useGetVendor(cuid, uid);
  const [activeSection, setActiveSection] = useState("company");
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [initialized, setInitialized] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const vendorInfo = vendor?.vendorInfo;

  useEffect(() => {
    if (vendor && !initialized) {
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
          coverageAmount:
            vendorInfo?.insuranceInfo?.coverageAmount ?? undefined,
          // ISO datetime (what the API validates); null means no expiry on file
          expirationDate: vendorInfo?.insuranceInfo?.expirationDate
            ? new Date(vendorInfo.insuranceInfo.expirationDate).toISOString()
            : null,
        },
        servicesOffered: {
          plumbing: vendorInfo?.servicesOffered?.plumbing ?? false,
          electrical: vendorInfo?.servicesOffered?.electrical ?? false,
          hvac: vendorInfo?.servicesOffered?.hvac ?? false,
          cleaning: vendorInfo?.servicesOffered?.cleaning ?? false,
          landscaping: vendorInfo?.servicesOffered?.landscaping ?? false,
          painting: vendorInfo?.servicesOffered?.painting ?? false,
          carpentry: vendorInfo?.servicesOffered?.carpentry ?? false,
          roofing: vendorInfo?.servicesOffered?.roofing ?? false,
          security: vendorInfo?.servicesOffered?.security ?? false,
          pestControl: vendorInfo?.servicesOffered?.pestControl ?? false,
          applianceRepair:
            vendorInfo?.servicesOffered?.applianceRepair ?? false,
          maintenance: vendorInfo?.servicesOffered?.maintenance ?? false,
          other: vendorInfo?.servicesOffered?.other ?? false,
        },
        serviceAreas: {
          maxDistance: vendorInfo?.serviceAreas?.maxDistance || 25,
        },
      });
      setInitialized(true);
    }
  }, [vendor, initialized, vendorInfo]);

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      vendorService.updateVendor(cuid, uid, data),
    onSuccess: () => {
      setFieldErrors({});
      message.success("Business profile updated successfully!");
      queryClient.invalidateQueries({
        queryKey: VENDOR_QUERY_KEYS.getVendorByUid(cuid, uid),
      });
      router.push(`/vendors/${cuid}/${uid}/account`);
    },
    onError: (error: any) => {
      const parsed = APIErrorHandler.parseError(error);
      if (parsed.type === "validation" && parsed.errors?.length) {
        setFieldErrors(APIErrorHandler.getFieldErrors(parsed.errors));
        openNotification(
          "error",
          "Validation Error",
          APIErrorHandler.formatValidationErrors(parsed.errors),
          { duration: 8 }
        );
      } else {
        message.error(
          parsed.message ||
            "Failed to update business profile. Please try again."
        );
      }
    },
  });

  const handleChange = (field: string, value: unknown) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (
    section: string,
    field: string,
    value: unknown
  ) => {
    const errorKey = `${section}.${field}`;
    if (fieldErrors[errorKey]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[errorKey];
        return next;
      });
    }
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
    updateMutation.mutate(formData);
  };

  return {
    uid,
    isLoading,
    initialized,
    formData,
    fieldErrors,
    activeSection,
    setActiveSection,
    isSaving: updateMutation.isPending,
    handleChange,
    handleNestedChange,
    handleBack,
    handleSave,
  };
}
