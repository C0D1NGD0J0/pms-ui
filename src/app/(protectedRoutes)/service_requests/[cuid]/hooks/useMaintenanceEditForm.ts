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

export function useMaintenanceEditForm(cuid: string, mruid: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const { data: requestData, isLoading } = useQuery({
    queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
    queryFn: () => maintenanceService.getRequest(cuid, mruid),
    enabled: !!cuid && !!mruid,
    throwOnError: false,
  });

  const request = useMemo(() => {
    const res = requestData as { data?: Record<string, unknown> } | undefined;
    return res?.data ?? null;
  }, [requestData]);

  const propertyAddress = useMemo(() => {
    const r = request as { propertyAddress?: string } | null;
    return r?.propertyAddress ?? "";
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
        "Service request has been updated successfully."
      );
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
      });
      router.push(`/service_requests/${cuid}/${mruid}`);
    },
    onError: (error) =>
      handleMutationError(error, "Failed to update the request."),
  });

  const handleSubmit = () => {
    const { hasErrors } = form.validate();
    if (!hasErrors) {
      mutation.mutate(form.values);
    }
  };

  return {
    form,
    handleSubmit,
    isSubmitting: mutation.isPending,
    isLoading,
    propertyAddress,
  };
}
