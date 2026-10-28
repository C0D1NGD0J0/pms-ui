import { z } from "zod";
import { useForm } from "@mantine/form";
import { useEffect, useState } from "react";
import { userService } from "@services/users";
import { USER_QUERY_KEYS } from "@utils/constants";
import { getApiErrorMessage } from "@utils/helpers";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  defaultProfileValues,
  ProfileFormValues,
  profileSchema,
} from "@validations/profile.validations";

// Reverse-maps a department to the permission checkboxes that represent it.
function permissionsFromDepartment(dept: string): string[] {
  const map: Record<string, string[]> = {
    management: ["properties", "tenants", "maintenance", "reports", "users"],
    accounting: ["billing", "reports"],
    maintenance: ["maintenance"],
    operations: ["properties", "tenants", "maintenance", "reports"],
    security: [],
    other: [],
  };
  return map[dept] ?? [];
}

// displayName is required in the full profile schema but the employee edit form
// does not render that field — make it optional here and derive it in the payload.
const employeeEditSchema = profileSchema.extend({
  personalInfo: profileSchema.shape.personalInfo.extend({
    displayName: z.string().optional().or(z.literal("")),
  }),
});

interface UseUserProfileEditFormProps {
  cuid: string;
  uid: string;
  userType: "employee" | "vendor";
  userData: any; // Employee or Vendor response
  /** The employee's current role string (e.g. "staff", "manager"). */
  currentRole?: string;
  /** When true, employeeId and startDate are included in the update payload. */
  canEditSensitiveFields?: boolean;
  /** Admin/super-admin: a changed staff department is saved through assignDepartment. */
  canChangeDepartment?: boolean;
  onSuccess?: () => void;
}

export function useUserProfileEditForm({
  cuid,
  uid,
  userType,
  userData,
  currentRole,
  canEditSensitiveFields = false,
  canChangeDepartment = false,
  onSuccess,
}: UseUserProfileEditFormProps) {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  // Tracks a role change requested in the UI — null means no change pending.
  const [pendingRole, setPendingRole] = useState<string | null>(null);

  const form = useForm<ProfileFormValues>({
    initialValues: defaultProfileValues,
    validateInputOnBlur: true,
    validateInputOnChange: false,
    validate: zod4Resolver(employeeEditSchema.partial()),
  });

  useEffect(() => {
    if (userData?.profile) {
      // Fallback: split fullName for users whose personalInfo was never populated
      const fullNameParts = (userData.profile.fullName || "")
        .trim()
        .split(/\s+/);
      const firstNameFallback =
        !userData.profile.firstName && fullNameParts.length >= 1
          ? fullNameParts[0]
          : "";
      const lastNameFallback =
        !userData.profile.lastName && fullNameParts.length >= 2
          ? fullNameParts.slice(1).join(" ")
          : "";

      const formValues: ProfileFormValues = {
        personalInfo: {
          firstName: userData.profile.firstName || firstNameFallback,
          lastName: userData.profile.lastName || lastNameFallback,
          displayName:
            userData.profile.displayName || userData.profile.fullName || "",
          email: userData.profile.email || "",
          phoneNumber: userData.profile.phoneNumber || "",
          location: (userData.profile as any).location || "",
          dob: null,
          avatar: {
            url: userData.profile.avatar?.url || "",
            filename: "",
            key: "",
          },
          bio: (userData.profile as any).about || "",
          headline: "",
        },
        settings: {
          theme: (userData.profile as any).settings?.theme || "light",
          loginType:
            (userData.profile as any).settings?.loginType || "password",
          timeZone: (userData.profile as any).settings?.timeZone || "UTC",
          lang: (userData.profile as any).settings?.lang || "en",
          gdprSettings: {
            dataRetentionPolicy:
              (userData.profile as any).settings?.gdprSettings
                ?.dataRetentionPolicy || "standard",
            dataProcessingConsent:
              (userData.profile as any).settings?.gdprSettings
                ?.dataProcessingConsent ?? false,
          },
        },
        employeeInfo: {
          jobTitle:
            userType === "employee"
              ? userData.employeeInfo?.position || ""
              : "",
          department:
            userType === "employee"
              ? userData.employeeInfo?.department || ""
              : "",
          // reportsTo is the supervisor's uid (the dropdown value and what the API
          // accepts) — never directManager, which is only their display name.
          reportsTo:
            userType === "employee"
              ? userData.employeeInfo?.supervisorUid || ""
              : "",
          employeeId:
            userType === "employee"
              ? userData.employeeInfo?.employeeId || ""
              : "",
          startDate:
            userType === "employee" && userData.employeeInfo?.hireDate
              ? new Date(userData.employeeInfo.hireDate)
              : null,
          permissions: permissionsFromDepartment(
            userType === "employee"
              ? userData.employeeInfo?.department || ""
              : ""
          ),
        },
        vendorInfo: {
          vendorId:
            userType === "vendor" ? userData.vendorInfo?.vendorId || "" : "",
          linkedVendorUid:
            userType === "vendor"
              ? userData.vendorInfo?.linkedVendorUid || ""
              : "",
          isLinkedAccount:
            userType === "vendor"
              ? (userData.vendorInfo?.isLinkedAccount ?? false)
              : false,
        },
        policies: {
          tos: {
            accepted:
              (userData.profile as any).policies?.tos?.accepted ?? false,
          },
          marketing: {
            accepted:
              (userData.profile as any).policies?.marketing?.accepted ?? false,
          },
        },
      };

      form.setValues(formValues);
    }
  }, [userData, userType]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => userService.updateUserProfile(cuid, uid, data),
    onSuccess: () => {
      openNotification(
        "success",
        `${userType === "employee" ? "Employee" : "Vendor"} Updated`,
        "Profile changes have been saved successfully."
      );
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.getUserByUid(cuid, uid),
      });
      queryClient.invalidateQueries({
        queryKey: [USER_QUERY_KEYS.getClientUsers, cuid],
      });
      onSuccess?.();
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Update Failed",
        getApiErrorMessage(error, `Failed to update ${userType}`)
      );
    },
  });

  const roleMutation = useMutation({
    mutationFn: (role: string) => userService.assignUserRole(cuid, uid, role),
    onSuccess: () => {
      openNotification(
        "success",
        "Role Updated",
        "User role has been changed."
      );
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.getUserByUid(cuid, uid),
      });
      queryClient.invalidateQueries({
        queryKey: [USER_QUERY_KEYS.getClientUsers, cuid],
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Role Update Failed",
        getApiErrorMessage(error, "Failed to update role")
      );
    },
  });

  const departmentMutation = useMutation({
    mutationFn: (department: string) =>
      userService.assignDepartment(cuid, uid, department),
    onSuccess: () => {
      openNotification(
        "success",
        "Department Updated",
        "Their access now follows the new department."
      );
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.getUserByUid(cuid, uid),
      });
      queryClient.invalidateQueries({
        queryKey: [USER_QUERY_KEYS.getClientUsers, cuid],
      });
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Department Update Failed",
        getApiErrorMessage(error, "Failed to update the department")
      );
    },
  });

  const handleSubmit = () => {
    const { hasErrors } = form.validate();
    if (hasErrors) return;

    const values = form.values;
    const derivedDisplayName =
      values.personalInfo.displayName ||
      `${values.personalInfo.firstName} ${values.personalInfo.lastName}`.trim();

    const payload: Record<string, any> = {
      personalInfo: {
        firstName: values.personalInfo.firstName,
        lastName: values.personalInfo.lastName,
        phoneNumber: values.personalInfo.phoneNumber || undefined,
        displayName: derivedDisplayName || undefined,
        bio: values.personalInfo.bio || undefined,
      },
    };

    if (userType === "employee") {
      payload.employeeInfo = {
        jobTitle: values.employeeInfo.jobTitle || undefined,
        reportsTo: values.employeeInfo.reportsTo || undefined,
        // employeeId and startDate are super-admin-only fields; only include them
        // in the payload when the actor has the required permission.
        ...(canEditSensitiveFields && {
          employeeId: values.employeeInfo.employeeId || undefined,
          startDate: values.employeeInfo.startDate
            ? values.employeeInfo.startDate.toISOString()
            : undefined,
        }),
      };
    }

    updateMutation.mutate(payload);

    // Department sets staff permissions, so it saves through its own admin-only endpoint
    const savedDepartment = userData?.employeeInfo?.department || "";
    const newDepartment = values.employeeInfo.department || "";
    const effectiveRole = pendingRole ?? currentRole;
    if (
      canChangeDepartment &&
      userType === "employee" &&
      effectiveRole === "staff" &&
      newDepartment &&
      newDepartment !== savedDepartment
    ) {
      departmentMutation.mutate(newDepartment);
    }

    // Fire role assignment only when it differs from the current role.
    if (pendingRole && pendingRole !== currentRole) {
      roleMutation.mutate(pendingRole);
    }
  };

  return {
    form,
    currentRole,
    pendingRole,
    setPendingRole,
    isSubmitting:
      updateMutation.isPending ||
      roleMutation.isPending ||
      departmentMutation.isPending,
    handleSubmit,
  };
}
