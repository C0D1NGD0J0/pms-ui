"use client";

import { useForm } from "@mantine/form";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "mantine-form-zod-resolver";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  defaultMaintenanceCreateValues,
  MaintenanceCreateFormValues,
  maintenanceCreateSchema,
} from "@validations/maintenanceRequest.validations";

export type { MaintenanceCreateFormValues };

interface ActiveLeaseInfo {
  propertyId: string;
  propertyAddress: string;
  unitNumber?: string | null;
}

export function useTenantMaintenanceEditForm(
  cuid: string,
  uid: string,
  mruid: string
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const { data: requestData, isLoading: isRequestLoading } = useQuery({
    queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
    queryFn: () => maintenanceService.getRequest(cuid, mruid),
    enabled: !!cuid && !!mruid,
    throwOnError: false,
  });

  const request = useMemo(() => {
    const res = requestData as { data?: ReturnType<typeof Object> } | undefined;
    return (
      (
        res as
          | { data?: { propertyAddress?: string; [key: string]: unknown } }
          | undefined
      )?.data ?? null
    );
  }, [requestData]);

  const activeLease = useMemo<ActiveLeaseInfo | null>(() => {
    if (!request) return null;
    const r = request as {
      propertyId?: string;
      propertyAddress?: string;
    };
    return {
      propertyId: r.propertyId ?? "",
      propertyAddress: r.propertyAddress ?? "",
      unitNumber: null,
    };
  }, [request]);

  const form = useForm<MaintenanceCreateFormValues>({
    initialValues: defaultMaintenanceCreateValues,
    validateInputOnBlur: true,
    validateInputOnChange: true,
    validate: zodResolver(maintenanceCreateSchema),
  });

  useEffect(() => {
    if (!request) return;
    const r = request as {
      propertyId?: string;
      title?: string;
      description?: { text?: string };
      category?: string;
      priority?: string;
      locationDescription?: string;
      permissionToEnter?: boolean;
      hasPets?: boolean;
      availabilityInfo?: { preferredDate?: string; options?: string[] };
    };
    form.setValues({
      propertyId: r.propertyId ?? "",
      title: r.title ?? "",
      description: r.description?.text ?? "",
      category: (r.category ?? "") as MaintenanceCreateFormValues["category"],
      priority: (r.priority ??
        "medium") as MaintenanceCreateFormValues["priority"],
      locationDescription: r.locationDescription ?? "",
      permissionToEnter: r.permissionToEnter ?? false,
      hasPets: r.hasPets ?? false,
      preferredDate: r.availabilityInfo?.preferredDate?.split("T")[0] ?? "",
      availability: (r.availabilityInfo?.options ??
        []) as MaintenanceCreateFormValues["availability"],
    });
  }, [requestData]);

  const mutation = useMutation({
    mutationFn: (values: MaintenanceCreateFormValues) =>
      maintenanceService.updateRequest(cuid, mruid, {
        title: values.title,
        description: { text: values.description },
        category: values.category,
        priority: values.priority,
        locationDescription: values.locationDescription || undefined,
        permissionToEnter: values.permissionToEnter,
        hasPet: values.hasPets,
        availabilityInfo: {
          preferredDate: values.preferredDate || undefined,
          options: values.availability,
        },
      }),
    onSuccess: () => {
      openNotification(
        "success",
        "Request Updated",
        "Your service request has been updated successfully."
      );
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
      });
      router.push(`/tenants/${cuid}/${uid}/service-requests/${mruid}`);
    },
    onError: (error) =>
      handleMutationError(error, "Failed to update the request."),
  });

  const handleSubmit = () => {
    const validation = form.validate();
    if (!validation.hasErrors) {
      mutation.mutate(form.values);
    }
  };

  return {
    form,
    handleSubmit,
    isSubmitting: mutation.isPending,
    activeLease,
    isLeaseLoading: isRequestLoading,
  };
}
