import { useAuth } from "@store/index";
import { useEffect, useState } from "react";
import { isValidLocale } from "@i18n/config";
import { userService } from "@services/users";
import { extractChanges } from "@utils/helpers";
import { UseFormReturnType } from "@mantine/form";
import { USER_QUERY_KEYS } from "@utils/constants";
import { useChangeLocale } from "@hooks/useLocale";
import { useEmailChange } from "@hooks/useEmailChange";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { ProfileFormValues } from "@validations/profile.validations";

import { useGetProfileInfo } from "./useGetUserProfile";

export function useProfileEditForm({
  profileForm,
  uid,
}: {
  profileForm: UseFormReturnType<ProfileFormValues>;
  uid?: string;
}) {
  const { user, client } = useAuth();
  const queryClient = useQueryClient();
  const { changeLocale } = useChangeLocale();
  const { openNotification } = useNotification();
  const [originalValues, setOriginalValues] =
    useState<ProfileFormValues | null>(null);

  let targetUid = uid || user?.uid || "";
  // Users may only change their own login email; tenants' emails are changed from the tenant edit page
  const isOwnProfile = !!user?.uid && targetUid === user.uid;
  const profileQueryKey = USER_QUERY_KEYS.getUserProfile(
    client?.cuid || "",
    targetUid
  );
  const emailChange = useEmailChange({
    cuid: client?.cuid || "",
    invalidateKeys: [profileQueryKey],
  });

  const {
    data: profileApiData,
    isLoading: isDataLoading,
    error,
  } = useGetProfileInfo(client?.cuid || "", targetUid);

  useEffect(() => {
    if (profileApiData) {
      const profile = profileApiData;

      const formValues: ProfileFormValues = {
        personalInfo: {
          firstName: profile.personalInfo?.firstName || "",
          lastName: profile.personalInfo?.lastName || "",
          displayName: profile.personalInfo?.displayName || "",
          email: profile.personalInfo?.email || "",
          location: profile.personalInfo?.location || "",
          dob: profile.personalInfo?.dob
            ? new Date(profile.personalInfo.dob)
            : null,
          avatar: {
            url: profile.personalInfo?.avatar?.url || "",
          },
          phoneNumber: profile.personalInfo?.phoneNumber || "",
          bio: profile.personalInfo?.about || profile.personalInfo?.bio || "",
          headline: profile.personalInfo?.headline || "",
        },
        settings: {
          theme: profile.settings?.theme || "light",
          loginType: profile.settings?.loginType || "password",
          timeZone: profile.settings?.timeZone || "UTC",
          lang: profile.settings?.lang || "en",
          gdprSettings: {
            dataRetentionPolicy:
              profile.settings?.gdprSettings?.dataRetentionPolicy || "standard",
            dataProcessingConsent:
              profile.settings?.gdprSettings?.dataProcessingConsent || false,
          },
        },
        employeeInfo: {
          jobTitle: profile.employeeInfo?.jobTitle || "",
          department: profile.employeeInfo?.department || "",
          reportsTo: profile.employeeInfo?.reportsTo || "",
          employeeId: profile.employeeInfo?.employeeId || "",
          startDate: profile.employeeInfo?.startDate
            ? new Date(profile.employeeInfo.startDate)
            : null,
          permissions: profile.roles || [],
        },
        vendorInfo: {
          vendorId: profile.vendorInfo?.vendorId || "",
          linkedVendorUid: profile.vendorInfo?.linkedVendorUid || "",
          isLinkedAccount: profile.vendorInfo?.isLinkedAccount || false,
        },
        policies: {
          tos: { accepted: profile.policies?.tos?.accepted || false },
          marketing: {
            accepted: profile.policies?.marketing?.accepted || false,
          },
        },
        documents: { items: [] },
        // profile.documents?.map((doc: any) => ({
        //   id: doc.id || "",
        //   name: doc.name || "",
        //   type: doc.type || "",
        //   file: doc.file || undefined,
        //   url: doc.url || "",
        //   filename: doc.filename || "",
        //   key: doc.key || "",
        //   uploadedAt: doc.uploadedAt ? new Date(doc.uploadedAt) : null,
        //   expiryDate: doc.expiryDate ? new Date(doc.expiryDate) : null,
        //   status: doc.status || "uploaded",
        // })) || [],
      };

      profileForm.setValues(formValues);
      setOriginalValues(formValues);
    }
  }, [profileApiData]);

  const updateProfileMutation = useMutation({
    mutationFn: (data: Partial<ProfileFormValues>) => {
      if (!client?.cuid) {
        throw new Error("Client ID is required");
      }
      if (targetUid === user?.uid) {
        targetUid = "";
      }
      return userService.updateUserProfile(client.cuid, targetUid, data as any);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Update Failed",
        error.message || "Failed to update profile. Please try again."
      );
    },
  });

  const handleUpdateSubmit = async (values: ProfileFormValues) => {
    if (!originalValues) {
      console.warn("Original values not available for comparison");
      return;
    }

    try {
      const changedValues: Partial<ProfileFormValues> = {
        ...(extractChanges(originalValues, values, {
          ignoreKeys: ["personalInfo.avatar.isUploading"], // Ignore upload state
        }) ?? {}),
      };

      // The login email only changes through the verified email-change flow
      const { email: newEmail, ...otherPersonalInfo } =
        (changedValues.personalInfo ?? {}) as Partial<
          ProfileFormValues["personalInfo"]
        >;
      if (Object.keys(otherPersonalInfo).length > 0) {
        changedValues.personalInfo =
          otherPersonalInfo as ProfileFormValues["personalInfo"];
      } else {
        delete changedValues.personalInfo;
      }
      const currentEmail = originalValues.personalInfo.email;
      const savedValues: ProfileFormValues = {
        ...values,
        personalInfo: { ...values.personalInfo, email: currentEmail },
      };

      if (newEmail && isOwnProfile) {
        await emailChange.requestEmailChange(newEmail);
        profileForm.setFieldValue("personalInfo.email", currentEmail);
        setOriginalValues(savedValues);
      }

      if (Object.keys(changedValues).length > 0) {
        await updateProfileMutation.mutateAsync(changedValues);

        openNotification(
          "success",
          "Profile Updated",
          "Your profile has been successfully updated."
        );

        if (client?.cuid) {
          queryClient.invalidateQueries({
            queryKey: USER_QUERY_KEYS.getUserProfile(client.cuid, targetUid),
          });
        }

        // Switch UI locale if the user changed their language preference
        const newLang = changedValues.settings?.lang;
        if (newLang && isValidLocale(newLang)) {
          changeLocale(newLang);
        }

        setOriginalValues(savedValues);
      } else if (!newEmail) {
        openNotification("info", "No Changes", "No changes detected to save.");
      }
    } catch {
      // Error already handled by updateProfileMutation onError
      if (client?.cuid) {
        queryClient.invalidateQueries({
          queryKey: USER_QUERY_KEYS.getUserProfile(client.cuid, targetUid),
        });
      }
    }
  };

  return {
    isDataLoading: isDataLoading || !profileApiData,
    profileData: profileApiData,
    hasError: updateProfileMutation.isError,
    isSuccess: updateProfileMutation.isSuccess,
    error: updateProfileMutation.error || error,
    successResponse: updateProfileMutation.data,
    isSubmitting: updateProfileMutation.isPending || emailChange.isRequesting,
    isOwnProfile,
    currentEmail: (profileApiData?.personalInfo?.email as string) ?? "",
    pendingEmail:
      (profileApiData?.personalInfo?.pendingEmail as string | null) ?? null,
    resendEmailChange: emailChange.resendEmailChange,
    cancelEmailChange: emailChange.cancelEmailChange,
    isEmailChangeBusy: emailChange.isResending || emailChange.isCancelling,
    handleUpdate: profileForm.onSubmit(handleUpdateSubmit),
  };
}
