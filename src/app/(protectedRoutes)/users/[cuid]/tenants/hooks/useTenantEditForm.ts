import { useEffect, useState } from "react";
import { userService } from "@services/users";
import { UseFormReturnType } from "@mantine/form";
import { USER_QUERY_KEYS } from "@utils/constants";
import { useEmailChange } from "@hooks/useEmailChange";
import { useNotification } from "@hooks/useNotification";
import { TenantFormValues } from "@validations/tenant.validations";
import { getApiErrorMessage, extractChanges } from "@utils/helpers";
import { useQueryClient, useMutation } from "@tanstack/react-query";

import { useGetClientTenant } from "./tenantHooks";

export function useTenantEditForm({
  tenantForm,
  cuid,
  uid,
}: {
  tenantForm: UseFormReturnType<TenantFormValues>;
  cuid: string;
  uid: string;
}) {
  const queryClient = useQueryClient();
  const { message } = useNotification();
  const [originalValues, setOriginalValues] = useState<TenantFormValues | null>(
    null
  );
  const [isFormHydrated, setIsFormHydrated] = useState(false);

  const { tenant, isLoading: isQueryLoading } = useGetClientTenant(cuid, uid, [
    "all",
  ]);

  const isDataLoading = isQueryLoading || !isFormHydrated;

  const emailChange = useEmailChange({
    cuid,
    uid,
    currentEmail: (tenant?.profile?.email as string) ?? "",
    pendingEmail: (tenant?.profile?.pendingEmail as string | null) ?? null,
    invalidateKeys: [USER_QUERY_KEYS.getClientTenant(cuid, uid)],
  });

  useEffect(() => {
    if (tenant?.profile && tenant?.tenantInfo) {
      const employerInfo = tenant.tenantInfo.employerInfo || [];
      const clientEmployerInfo = employerInfo.filter(
        (emp: any) => emp.cuid === cuid
      );

      const formValues: TenantFormValues = {
        personalInfo: {
          firstName: tenant.profile.firstName || "",
          lastName: tenant.profile.lastName || "",
          email: tenant.profile.email || "",
          phoneNumber: tenant.profile.phoneNumber || "",
          displayName: tenant.profile.displayName || "",
          headline: tenant.profile.headline || "",
          bio: tenant.profile.bio || "",
          location: tenant.profile.location || "",
          dob: tenant.profile.dob || "",
          avatar: {
            url: tenant.profile.avatar?.url || "",
            filename: tenant.profile.avatar?.filename || "",
            key: tenant.profile.avatar?.key || "",
          },
        },
        tenantInfo: {
          employerInfo: clientEmployerInfo.map((emp: any) => ({
            companyName: emp.companyName || "",
            position: emp.position || "",
            monthlyIncome: emp.monthlyIncome || 0,
            contactPerson: emp.contactPerson || "",
            companyAddress: emp.companyAddress || "",
            contactEmail: emp.contactEmail || "",
          })),
          rentalReferences: (tenant.tenantInfo.rentalReferences || []).map(
            (ref: any) => ({
              landlordName: ref.landlordName || "",
              landlordEmail: ref.landlordEmail || "",
              landlordContact: ref.landlordContact || "",
              durationMonths: ref.durationMonths || 0,
              reasonForLeaving: ref.reasonForLeaving || "",
              propertyAddress: ref.propertyAddress || "",
            })
          ),
          pets: (tenant.tenantInfo.pets || []).map((pet: any) => ({
            type: pet.type || "",
            breed: pet.breed || "",
            isServiceAnimal: pet.isServiceAnimal || false,
          })),
          emergencyContact: {
            name: tenant.tenantInfo.emergencyContact?.name || "",
            phone: tenant.tenantInfo.emergencyContact?.phone || "",
            relationship:
              tenant.tenantInfo.emergencyContact?.relationship || "",
            email: tenant.tenantInfo.emergencyContact?.email || "",
          },
        },
      };

      tenantForm.setValues(formValues);
      setOriginalValues(formValues);
      setIsFormHydrated(true);
    }
  }, [tenant, cuid]);

  const updateTenantMutation = useMutation({
    mutationFn: async (data: Partial<TenantFormValues>) =>
      await userService.updateTenant(cuid, uid, data),
    onSuccess: () => {
      message.success("Tenant updated successfully!");
      queryClient.invalidateQueries({
        queryKey: [`/users/${cuid}/filtered-tenants`],
      });
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.getClientTenant(cuid, uid),
      });
    },
    onError: (error: any) => {
      message.error(getApiErrorMessage(error, "Failed to update tenant"));
    },
  });

  const handleUpdateSubmit = async (values: TenantFormValues) => {
    if (!originalValues) {
      console.warn("Original values not available for comparison");
      return;
    }

    const changedValues = (extractChanges(originalValues, values) ??
      {}) as Partial<TenantFormValues>;
    const currentEmail = originalValues.personalInfo.email;

    const result = await emailChange.submitWithEmail(
      changedValues,
      (changes) => updateTenantMutation.mutateAsync(changes),
      () => tenantForm.setFieldValue("personalInfo.email", currentEmail)
    );

    if (!result.hasChanges) {
      message.info("No changes detected to save.");
      return;
    }
    if (result.changesSaved) {
      setOriginalValues({
        ...values,
        personalInfo: { ...values.personalInfo, email: currentEmail },
      });
    }
  };

  return {
    isDataLoading,
    tenantData: tenant,
    isSubmitting: updateTenantMutation.isPending || emailChange.isRequesting,
    emailChangeBanner: emailChange.bannerProps,
    handleUpdate: tenantForm.onSubmit(handleUpdateSubmit),
  };
}
