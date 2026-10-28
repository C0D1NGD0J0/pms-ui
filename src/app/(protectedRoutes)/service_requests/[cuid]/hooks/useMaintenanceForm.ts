import { useForm } from "@mantine/form";
import { useRouter } from "next/navigation";
import { propertyService } from "@services/property";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { propertyUnitService } from "@services/propertyUnit";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useOptimisticMedia } from "@hooks/useOptimisticMedia";
import {
  defaultMaintenanceCreateValues,
  MaintenanceCreateFormValues,
  maintenanceCreateSchema,
} from "@validations/maintenanceRequest.validations";

import { getRequestMediaKey } from "../utils/maintenanceMedia";

export type { MaintenanceCreateFormValues };

export function useMaintenanceForm(cuid: string) {
  const router = useRouter();
  const { openNotification } = useNotification();
  // A new request has no cached detail yet — the detail page fetches it on mount
  const requestMedia = useOptimisticMedia({
    queryKey: getRequestMediaKey(cuid),
    invalidateKeys: [
      MAINTENANCE_QUERY_KEYS.getRequests(cuid),
      MAINTENANCE_QUERY_KEYS.getStats(cuid),
    ],
  });

  const form = useForm<MaintenanceCreateFormValues>({
    initialValues: defaultMaintenanceCreateValues,
    validateInputOnBlur: true,
    validate: zod4Resolver(maintenanceCreateSchema),
  });

  const selectedPropertyId = form.values.propertyId;

  const { data: propertiesData, isLoading: isLoadingProperties } = useQuery({
    queryKey: ["mr-properties", cuid],
    queryFn: async () => {
      const res = await propertyService.getClientProperties(cuid);
      return res?.items || [];
    },
    enabled: !!cuid,
    staleTime: 5 * 60 * 1000,
  });

  const { data: unitsData, isLoading: isLoadingUnits } = useQuery({
    queryKey: ["mr-units", cuid, selectedPropertyId],
    queryFn: async () => {
      const res = await propertyUnitService.getPropertyUnits(
        cuid,
        selectedPropertyId
      );
      return res?.items || [];
    },
    enabled: !!cuid && !!selectedPropertyId,
    staleTime: 5 * 60 * 1000,
  });

  const propertyOptions = (propertiesData ?? []).map((p) => ({
    value: p.pid,
    label: p.name,
  }));

  const selectedProperty = (propertiesData ?? []).find(
    (p) => p.pid === selectedPropertyId
  );

  const showUnitField =
    !!selectedPropertyId &&
    !!selectedProperty &&
    selectedProperty.maxAllowedUnits > 1;

  const unitOptions = (unitsData ?? []).map((u) => ({
    value: u.puid,
    label: u.unitNumber,
  }));

  const mutation = useMutation({
    mutationFn: (args: {
      values: MaintenanceCreateFormValues;
      mediaFiles?: File[];
    }) => {
      const { values, mediaFiles } = args;
      return maintenanceService.createRequest(cuid, {
        pid: values.propertyId,
        puid: values.unitId || undefined,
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
        media: mediaFiles,
      });
    },
    onSuccess: (res) => {
      openNotification(
        "success",
        "Request Submitted",
        "Your service request has been submitted successfully."
      );
      const mruid = (res as { data?: { mruid?: string } })?.data?.mruid;
      if (mruid) {
        router.push(`/service_requests/${cuid}/${mruid}`);
      } else {
        router.push(`/service_requests/${cuid}`);
      }
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Submission Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to submit request. Please try again."
      );
    },
  });

  const handleSubmit = (mediaFiles?: File[]) => {
    const validation = form.validate();
    if (!validation.hasErrors) {
      requestMedia
        .upload(mediaFiles ?? [], () =>
          mutation.mutateAsync({ values: form.values, mediaFiles })
        )
        .catch(() => {
          // Error already handled by mutation onError
        });
    }
  };

  return {
    form,
    handleSubmit,
    isSubmitting: mutation.isPending,
    requestMedia,
    propertyOptions,
    unitOptions,
    showUnitField,
    isLoadingProperties,
    isLoadingUnits,
  };
}
