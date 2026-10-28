"use client";

import omit from "lodash/omit";
import { useForm } from "@mantine/form";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { userService } from "@services/users";
import { USER_QUERY_KEYS } from "@utils/constants";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  useUpdateVendor,
  useGetVendor,
} from "@users/vendors/hooks/vendorHooks";
import {
  getApiErrorMessage,
  extractChanges,
  validateForm,
} from "@utils/helpers";
import {
  defaultVendorEditValues,
  VendorEditFormValues,
  vendorEditSchema,
} from "@validations/profile.validations";

interface UseVendorEditFormProps {
  cuid: string;
  uid: string;
}

const SERVICE_OPTIONS = [
  { id: "plumbing", label: "Plumbing" },
  { id: "electrical", label: "Electrical" },
  { id: "hvac", label: "HVAC" },
  { id: "carpentry", label: "Carpentry" },
  { id: "painting", label: "Painting" },
  { id: "landscaping", label: "Landscaping" },
  { id: "cleaning", label: "Cleaning" },
  { id: "roofing", label: "Roofing" },
  { id: "security", label: "Security" },
  { id: "pestControl", label: "Pest Control" },
  { id: "applianceRepair", label: "Appliance Repair" },
  { id: "maintenance", label: "General Maintenance" },
  { id: "other", label: "Other" },
] as const;

const BUSINESS_TYPE_OPTIONS = [
  { value: "", label: "Select business type" },
  { value: "general_contractor", label: "General Contractor" },
  { value: "plumbing", label: "Plumbing" },
  { value: "electrical", label: "Electrical" },
  { value: "hvac", label: "HVAC" },
  { value: "landscaping", label: "Landscaping" },
  { value: "cleaning_services", label: "Cleaning Services" },
  { value: "security_services", label: "Security Services" },
  { value: "professional_services", label: "Professional Services" },
  { value: "maintenance_services", label: "Maintenance Services" },
  { value: "specialty_contractor", label: "Specialty Contractor" },
  { value: "property_management", label: "Property Management" },
  { value: "other", label: "Other" },
] as const;

const MAX_DISTANCE_OPTIONS = [
  { value: 10, label: "Up to 10 km" },
  { value: 15, label: "Up to 15 km" },
  { value: 25, label: "Up to 25 km" },
  { value: 50, label: "Up to 50 km" },
] as const;

export function useVendorEditForm({ cuid, uid }: UseVendorEditFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const [originalValues, setOriginalValues] =
    useState<VendorEditFormValues | null>(null);

  const { vendor, isLoading, isError } = useGetVendor(cuid, uid, false, true);

  const updateVendorMutation = useUpdateVendor(cuid, uid);

  // The route carries the vendor's vuid; the profile belongs to its primary account holder
  const primaryUserUid = vendor?.profile?.uid ?? "";

  const updateProfileMutation = useMutation({
    mutationFn: (data: any) => {
      if (!primaryUserUid) throw new Error("Vendor account holder not found");
      return userService.updateUserProfile(cuid, primaryUserUid, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.getUserByUid(cuid, primaryUserUid),
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Update Failed",
        getApiErrorMessage(error, "Failed to update profile")
      );
    },
  });

  const form = useForm<VendorEditFormValues>({
    initialValues: defaultVendorEditValues,
    validateInputOnBlur: true,
    validateInputOnChange: false,
    validate: zod4Resolver(vendorEditSchema),
  });

  useEffect(() => {
    if (!vendor?.profile || !vendor?.vendorInfo) return;

    const profile = vendor.profile;
    const vi = vendor.vendorInfo;

    const fullNameParts = (profile.fullName || "").trim().split(/\s+/);
    const firstNameFallback =
      !profile.firstName && fullNameParts.length >= 1 ? fullNameParts[0] : "";
    const lastNameFallback =
      !profile.lastName && fullNameParts.length >= 2
        ? fullNameParts.slice(1).join(" ")
        : "";

    const formValues: VendorEditFormValues = {
      personalInfo: {
        firstName: profile.firstName || firstNameFallback,
        lastName: profile.lastName || lastNameFallback,
        email: profile.email || "",
        phoneNumber: profile.phoneNumber || "",
      },
      companyName: vi.companyName || "",
      businessType: vi.businessType || "",
      yearsInBusiness: vi.yearsInBusiness ?? 0,
      registrationNumber: vi.registrationNumber || "",
      taxId: vi.taxId || "",
      address: {
        fullAddress: vi.address?.fullAddress || "",
        street: vi.address?.street || "",
        streetNumber: vi.address?.streetNumber || "",
        unitNumber: vi.address?.unitNumber || "",
        city: vi.address?.city || "",
        state: vi.address?.state || "",
        country: vi.address?.country || "",
        postCode: vi.address?.postCode || "",
      },
      contactPerson: {
        name: vi.contactPerson?.name || "",
        jobTitle: vi.contactPerson?.jobTitle || "",
        email: vi.contactPerson?.email || "",
        phone: vi.contactPerson?.phone || "",
        department: vi.contactPerson?.department || "",
      },
      servicesOffered: {
        plumbing: vi.servicesOffered?.plumbing ?? false,
        electrical: vi.servicesOffered?.electrical ?? false,
        hvac: vi.servicesOffered?.hvac ?? false,
        carpentry: vi.servicesOffered?.carpentry ?? false,
        painting: vi.servicesOffered?.painting ?? false,
        landscaping: vi.servicesOffered?.landscaping ?? false,
        cleaning: vi.servicesOffered?.cleaning ?? false,
        roofing: vi.servicesOffered?.roofing ?? false,
        security: vi.servicesOffered?.security ?? false,
        pestControl: vi.servicesOffered?.pestControl ?? false,
        applianceRepair: vi.servicesOffered?.applianceRepair ?? false,
        maintenance: vi.servicesOffered?.maintenance ?? false,
        other: vi.servicesOffered?.other ?? false,
      },
      serviceAreas: {
        baseLocation:
          typeof vi.serviceAreas?.baseLocation === "string"
            ? vi.serviceAreas.baseLocation
            : vi.serviceAreas?.baseLocation?.address || "",
        maxDistance: vi.serviceAreas?.maxDistance ?? 25,
      },
      insuranceInfo: {
        provider: vi.insuranceInfo?.provider || "",
        policyNumber: vi.insuranceInfo?.policyNumber || "",
        expirationDate: vi.insuranceInfo?.expirationDate
          ? typeof vi.insuranceInfo.expirationDate === "string"
            ? vi.insuranceInfo.expirationDate
            : (vi.insuranceInfo.expirationDate as Date).toISOString()
          : null,
        coverageAmount: vi.insuranceInfo?.coverageAmount ?? 0,
      },
    };

    form.setValues(formValues);
    setOriginalValues(formValues);
  }, [vendor]);

  const isSubmitting =
    updateVendorMutation.isPending || updateProfileMutation.isPending;

  const handleSubmit = async () => {
    if (
      !validateForm(
        form,
        openNotification,
        "Validation Error",
        "Please fix the form errors before saving."
      )
    )
      return;

    const values = form.values;
    const baseline = originalValues ?? defaultVendorEditValues;

    try {
      const promises: Promise<any>[] = [];

      // A vendor's login email is theirs to change (verified flow); never sent from this form
      const baselinePersonalInfo = omit(baseline.personalInfo, "email");
      const personalInfo = omit(values.personalInfo, "email");
      const profileChanged = extractChanges(baselinePersonalInfo, personalInfo);
      if (profileChanged && Object.keys(profileChanged).length > 0) {
        promises.push(updateProfileMutation.mutateAsync({ personalInfo }));
      }

      const vendorPayload: Record<string, any> = {};
      if (values.companyName !== baseline.companyName) {
        vendorPayload.companyName = values.companyName;
      }
      if (values.businessType !== baseline.businessType) {
        vendorPayload.businessType = values.businessType;
      }
      if (values.yearsInBusiness !== baseline.yearsInBusiness) {
        vendorPayload.yearsInBusiness = values.yearsInBusiness;
      }
      if (values.registrationNumber !== baseline.registrationNumber) {
        vendorPayload.registrationNumber = values.registrationNumber;
      }
      if (values.taxId !== baseline.taxId) {
        vendorPayload.taxId = values.taxId;
      }

      const contactChanged = extractChanges(
        (baseline.contactPerson || {}) as Record<string, unknown>,
        (values.contactPerson || {}) as Record<string, unknown>
      );
      if (contactChanged && Object.keys(contactChanged).length > 0) {
        vendorPayload.contactPerson = values.contactPerson;
      }

      const servicesChanged = extractChanges(
        (baseline.servicesOffered || {}) as Record<string, unknown>,
        (values.servicesOffered || {}) as Record<string, unknown>
      );
      if (servicesChanged && Object.keys(servicesChanged).length > 0) {
        vendorPayload.servicesOffered = values.servicesOffered;
      }

      const serviceAreasChanged = extractChanges(
        (baseline.serviceAreas || {}) as Record<string, unknown>,
        (values.serviceAreas || {}) as Record<string, unknown>
      );
      if (serviceAreasChanged && Object.keys(serviceAreasChanged).length > 0) {
        vendorPayload.serviceAreas = values.serviceAreas;
      }

      const insuranceChanged = extractChanges(
        (baseline.insuranceInfo || {}) as Record<string, unknown>,
        (values.insuranceInfo || {}) as Record<string, unknown>
      );
      if (insuranceChanged && Object.keys(insuranceChanged).length > 0) {
        vendorPayload.insuranceInfo = values.insuranceInfo;
      }

      const addressChanged = extractChanges(
        (baseline.address || {}) as Record<string, unknown>,
        (values.address || {}) as Record<string, unknown>
      );
      if (addressChanged && Object.keys(addressChanged).length > 0) {
        vendorPayload.address = values.address;
      }

      if (Object.keys(vendorPayload).length > 0) {
        promises.push(updateVendorMutation.mutateAsync(vendorPayload));
      }

      if (promises.length === 0) {
        openNotification("info", "No Changes", "No changes were detected.");
        return;
      }

      await Promise.all(promises);
      openNotification(
        "success",
        "Vendor Updated",
        "Vendor profile has been saved successfully."
      );
      setOriginalValues(values);
      router.push(`/users/${cuid}/vendors/${uid}`);
    } catch (error) {
      void error;
      openNotification(
        "error",
        "Update Failed",
        "An unexpected error occurred. Please try again."
      );
    }
  };

  const handleCancel = () => {
    router.back();
  };

  // ── Accordion helpers ──────────────────────────────────────────────────────
  const hasFieldErrors = (fields: string[]) => {
    return fields.some((f) => !!form.errors[f]);
  };

  const isSectionCompleted = (fields: string[], requiredFields: string[]) => {
    return requiredFields.every((f) => {
      const parts = f.split(".");
      let value: any = form.values;
      for (const part of parts) {
        value = value?.[part];
      }
      return value !== undefined && value !== "" && value !== null;
    });
  };

  return {
    form,
    vendor,
    isLoading,
    isError,
    isSubmitting,
    handleSubmit,
    handleCancel,
    hasFieldErrors,
    isSectionCompleted,
    SERVICE_OPTIONS,
    BUSINESS_TYPE_OPTIONS,
    MAX_DISTANCE_OPTIONS,
  };
}
