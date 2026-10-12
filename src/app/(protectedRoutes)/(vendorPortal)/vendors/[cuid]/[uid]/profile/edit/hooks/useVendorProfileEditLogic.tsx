"use client";

import { Icon } from "@components/Icon";
import { useForm } from "@mantine/form";
import { useAuth } from "@store/auth.store";
import { useRouter } from "next/navigation";
import { userService } from "@services/users";
import { USER_QUERY_KEYS } from "@utils/constants";
import { useEmailChange } from "@hooks/useEmailChange";
import { zodResolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { AccordionItem } from "@components/Accordion/interface";
import { getApiErrorMessage, validateForm } from "@utils/helpers";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useGetProfileInfo } from "@app/(protectedRoutes)/profile/hooks";
import { EmailChangePendingBanner } from "@components/EmailChangePendingBanner";
import React, {
  useCallback,
  useEffect,
  useState,
  useMemo,
  useRef,
} from "react";

import { VendorProfilePhotoTab, PersonalInfoEditTab } from "../components";
import {
  type VendorPersonalInfoFormValues,
  vendorProfileSchema,
} from "../components/PersonalInfoEditTab";

const defaultValues: VendorPersonalInfoFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phoneNumber: "",
  displayName: "",
  location: "",
  headline: "",
};

export function useVendorProfileEditLogic(cuid: string, uid: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { openNotification } = useNotification();
  const [activeTab, setActiveTab] = useState("photo");

  // Use the logged-in user's own uid — the URL [uid] is the vendor entity vuid,
  // not the personal user id, so passing it to profile_details causes a 403.
  const { data, isLoading } = useGetProfileInfo(cuid, user?.uid);
  // Map profile API shape → vendor shape expected by form population and photo tab.
  // Must be memoized — an inline object literal creates a new reference every render,
  // which would cause the form population useEffect to loop infinitely.
  const vendor = useMemo(
    () => (data ? { profile: data.personalInfo } : null),
    [data]
  );

  const form = useForm<VendorPersonalInfoFormValues>({
    initialValues: defaultValues,
    validateInputOnBlur: true,
    validateInputOnChange: false,
    validate: zodResolver(vendorProfileSchema),
  });

  useEffect(() => {
    if (!vendor?.profile) return;
    const p = vendor.profile;

    const fullNameParts = (p.fullName || "").trim().split(/\s+/);
    const firstNameFallback =
      !p.firstName && fullNameParts.length >= 1 ? fullNameParts[0] : "";
    const lastNameFallback =
      !p.lastName && fullNameParts.length >= 2
        ? fullNameParts.slice(1).join(" ")
        : "";

    form.setValues({
      firstName: p.firstName || firstNameFallback,
      lastName: p.lastName || lastNameFallback,
      email: p.email || "",
      phoneNumber: p.phoneNumber || "",
      displayName: (p as any).displayName || "",
      location: (p as any).location || "",
      headline: (p as any).headline || "",
    });
  }, [vendor]);

  const updateProfileMutation = useMutation({
    mutationFn: (data: any) =>
      userService.updateUserProfile(cuid, user?.uid ?? uid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.getUserProfile(cuid, user?.uid ?? uid),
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

  const profileQueryKey = USER_QUERY_KEYS.getUserProfile(
    cuid,
    user?.uid ?? uid
  );
  const emailChange = useEmailChange({
    cuid,
    uid: user?.uid ?? uid,
    currentEmail: data?.personalInfo?.email ?? "",
    pendingEmail: data?.personalInfo?.pendingEmail ?? null,
    invalidateKeys: [profileQueryKey],
  });

  const isSubmitting =
    updateProfileMutation.isPending || emailChange.isRequesting;

  const handleUpdate = async () => {
    if (
      !validateForm(
        form,
        openNotification,
        "Validation Error",
        "Please fix the form errors before saving."
      )
    )
      return;

    const result = await emailChange.submitWithEmail(
      { personalInfo: form.values },
      (changes) => updateProfileMutation.mutateAsync(changes)
    );
    if (!result.allSucceeded) return;

    openNotification(
      "success",
      "Profile Updated",
      "Your profile has been saved successfully."
    );
    router.push(`/vendors/${cuid}/${uid}/profile`);
  };

  const handleBack = () => router.push(`/vendors/${cuid}/${uid}/profile`);

  const pendingPhotoRef = useRef<File | null>(null);
  const handleFileChange = useCallback((file: File | null) => {
    pendingPhotoRef.current = file;
  }, []);

  const hasTabErrors = (fields: string[]) =>
    fields.some((f) => !!form.errors[f]);

  const accordionItems: AccordionItem[] = useMemo(
    () => [
      {
        id: "photo",
        label: "Profile Photo",
        subtitle: "Upload or change your profile picture",
        icon: <Icon name="bx-image" />,
        hasError: false,
        content: (
          <VendorProfilePhotoTab
            currentAvatarUrl={vendor?.profile?.avatar?.url}
            onFileChange={handleFileChange}
          />
        ),
      },
      {
        id: "personal",
        label: "Personal Info",
        icon: <Icon name="bx-user" />,
        hasError: hasTabErrors(["firstName", "lastName", "email"]),
        isCompleted: !!(
          form.values.firstName &&
          form.values.lastName &&
          form.values.email
        ),
        content: (
          <PersonalInfoEditTab
            form={form}
            emailNotice={
              <EmailChangePendingBanner {...emailChange.bannerProps} />
            }
          />
        ),
      },
    ],
    [
      form.errors,
      form.values,
      vendor?.profile?.avatar?.url,
      handleFileChange,
      emailChange.bannerProps,
    ]
  );

  return {
    isLoading,
    isSubmitting,
    activeTab,
    setActiveTab,
    accordionItems,
    handleUpdate,
    handleBack,
  };
}
