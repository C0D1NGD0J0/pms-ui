"use client";

import { useForm } from "@mantine/form";
import { useRouter } from "next/navigation";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import type { MediaItem } from "@components/ImageGallery";
import { maintenanceService } from "@services/maintenance";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useOptimisticMedia } from "@hooks/useOptimisticMedia";
import { useCallback, useEffect, useState, useMemo } from "react";
import { useUnsavedChangesWarning } from "@hooks/useUnsavedChangesWarning";
import type {
  MaintenanceRequest,
  MRMedia,
} from "@interfaces/maintenanceRequest.interface";
import {
  mergeSavedRequestMedia,
  getRequestMediaKey,
} from "@app/(protectedRoutes)/service_requests/[cuid]/utils/maintenanceMedia";
import {
  defaultMaintenanceCreateValues,
  MaintenanceCreateFormValues,
  maintenanceCreateSchema,
} from "@validations/maintenanceRequest.validations";

export type { MaintenanceCreateFormValues };

const VIDEO_EXT_RE = /\.(mp4|webm|mov|avi|mkv|ogv)(\?.*)?$/i;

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
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  // Same key and shape as the detail page (useTenantServiceRequest), which shares this cache
  const { data: requestData, isLoading: isRequestLoading } = useQuery({
    queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
    queryFn: async () => {
      const res = await maintenanceService.getRequest(cuid, mruid);
      return (res as { data: MaintenanceRequest }).data;
    },
    enabled: !!cuid && !!mruid,
    throwOnError: false,
    refetchOnMount: true,
  });

  const request = useMemo(
    () => (requestData ?? null) as Record<string, unknown> | null,
    [requestData]
  );

  // Seeds the request detail cache with the saved media and refetches it (and the lists)
  const requestMedia = useOptimisticMedia({
    queryKey: getRequestMediaKey(cuid, mruid),
    mergeSaved: mergeSavedRequestMedia,
    invalidateKeys: [
      MAINTENANCE_QUERY_KEYS.getRequests(cuid),
      MAINTENANCE_QUERY_KEYS.getStats(cuid),
    ],
  });

  const [removedMediaKeys, setRemovedMediaKeys] = useState<string[]>([]);

  const removeMediaItem = useCallback((key: string) => {
    setRemovedMediaKeys((prev) => [...prev, key]);
  }, []);

  const existingMedia = useMemo<MediaItem[]>(() => {
    const media = (request as { media?: MRMedia[] } | null)?.media;
    if (!media?.length) return [];
    return media
      .filter((m) => !removedMediaKeys.includes(m.key ?? ""))
      .map((m) => ({
        url: m.url,
        type: VIDEO_EXT_RE.test(m.url)
          ? ("video" as const)
          : ("image" as const),
        filename: m.filename ?? m.url.split("/").pop(),
        uploadedAt: m.uploadedAt,
        key: m.key,
      }));
  }, [request, removedMediaKeys]);

  const activeLease = useMemo<ActiveLeaseInfo | null>(() => {
    if (!request) return null;
    const r = request as {
      propertyId?: string;
      propertyAddress?: string;
      propertyUnit?: { unitNumber?: string | null } | null;
    };
    return {
      propertyId: r.propertyId ?? "",
      propertyAddress: r.propertyAddress ?? "",
      unitNumber: r.propertyUnit?.unitNumber ?? null,
    };
  }, [request]);

  // Redirect away if the request is fully locked (awaiting_invoice, completed, cancelled)
  useEffect(() => {
    const r = request as { status?: string } | null;
    if (!r?.status) return;
    if (["awaiting_invoice", "completed", "cancelled"].includes(r.status)) {
      router.replace(`/tenants/${cuid}/${uid}/service-requests/${mruid}`);
    }
  }, [request, cuid, uid, mruid, router]);

  // Limited edit: assigned / in_progress allow only hasPets + scheduling fields
  const isLimitedEdit = useMemo(() => {
    const r = request as { status?: string } | null;
    return !!r?.status && ["assigned", "in_progress"].includes(r.status);
  }, [request]);

  const form = useForm<MaintenanceCreateFormValues>({
    initialValues: defaultMaintenanceCreateValues,
    validateInputOnBlur: true,
    validate: zod4Resolver(maintenanceCreateSchema),
  });

  useUnsavedChangesWarning(form.isDirty());

  useEffect(() => {
    if (!request) return;
    const r = request as {
      propertyId?: string;
      propertyUnit?: {
        unitNumber?: string | null;
        puid?: string | null;
      } | null;
      title?: string;
      description?: { text?: string };
      category?: string;
      priority?: string;
      locationDescription?: string;
      permissionToEnter?: boolean;
      hasPet?: boolean;
      availabilityInfo?: { preferredDate?: string; options?: string[] };
    };
    const loadedValues: MaintenanceCreateFormValues = {
      propertyId: r.propertyId ?? "",
      unitId: r.propertyUnit?.puid ?? "",
      title: r.title ?? "",
      description: r.description?.text ?? "",
      category: (r.category ?? "") as MaintenanceCreateFormValues["category"],
      priority: (r.priority ??
        "medium") as MaintenanceCreateFormValues["priority"],
      locationDescription: r.locationDescription ?? "",
      permissionToEnter: r.permissionToEnter ?? false,
      hasPets: r.hasPet ?? false,
      preferredDate: r.availabilityInfo?.preferredDate?.split("T")[0] ?? "",
      availability: (r.availabilityInfo?.options ??
        []) as MaintenanceCreateFormValues["availability"],
    };
    form.setValues(loadedValues);
    form.resetDirty(loadedValues);
  }, [requestData]);

  const mutation = useMutation({
    mutationFn: async (args: {
      values: MaintenanceCreateFormValues;
      mediaFiles?: File[];
      limitedEdit: boolean;
    }) => {
      const payload = args.limitedEdit
        ? {
            hasPet: args.values.hasPets,
            availabilityInfo: {
              preferredDate: args.values.preferredDate || undefined,
              options: args.values.availability,
            },
          }
        : {
            title: args.values.title,
            description: { text: args.values.description },
            category: args.values.category,
            priority: args.values.priority,
            locationDescription: args.values.locationDescription || undefined,
            permissionToEnter: args.values.permissionToEnter,
            hasPet: args.values.hasPets,
            availabilityInfo: {
              preferredDate: args.values.preferredDate || undefined,
              options: args.values.availability,
            },
            mediaToRemove: removedMediaKeys.length
              ? removedMediaKeys
              : undefined,
          };
      const result = await maintenanceService.updateRequest(
        cuid,
        mruid,
        payload,
        args.limitedEdit ? undefined : args.mediaFiles
      );
      return result;
    },
    onSuccess: () => {
      openNotification(
        "success",
        "Request Updated",
        "Your service request has been updated successfully."
      );
    },
    onError: (error) => {
      handleMutationError(error, "Failed to update the request.");
    },
  });

  const handleSubmit = (mediaFiles?: File[]) => {
    const { hasErrors } = form.validate();
    if (!hasErrors) {
      const uploadedFiles = isLimitedEdit ? [] : (mediaFiles ?? []);
      requestMedia
        .upload(uploadedFiles, () =>
          mutation.mutateAsync({
            values: form.values,
            mediaFiles,
            limitedEdit: isLimitedEdit,
          })
        )
        // Navigate once the detail cache is seeded from the response
        .then(() =>
          router.push(`/tenants/${cuid}/${uid}/service-requests/${mruid}`)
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
    isLimitedEdit,
    activeLease,
    isLeaseLoading: isRequestLoading,
    existingMedia,
    removeMediaItem,
  };
}
