"use client";

import { useForm } from "@mantine/form";
import { useRouter } from "next/navigation";
import { zodResolver } from "mantine-form-zod-resolver";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import type { MediaItem } from "@components/ImageGallery";
import { maintenanceService } from "@services/maintenance";
import { useCallback, useEffect, useState, useMemo } from "react";
import type { MRMedia } from "@interfaces/maintenanceRequest.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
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
    const res = requestData as { data?: Record<string, unknown> } | undefined;
    return res?.data ?? null;
  }, [requestData]);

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
    validateInputOnChange: true,
    validate: zodResolver(maintenanceCreateSchema),
  });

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
    form.setValues({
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
    });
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
      queryClient.invalidateQueries({
        queryKey: MAINTENANCE_QUERY_KEYS.getRequest(cuid, mruid),
      });
      router.push(`/tenants/${cuid}/${uid}/service-requests/${mruid}`);
    },
    onError: (error) => {
      handleMutationError(error, "Failed to update the request.");
    },
  });

  const handleSubmit = (mediaFiles?: File[]) => {
    const { hasErrors } = form.validate();
    if (!hasErrors) {
      mutation.mutate({
        values: form.values,
        mediaFiles,
        limitedEdit: isLimitedEdit,
      });
    }
  };

  return {
    form,
    handleSubmit,
    isSubmitting: mutation.isPending,
    isLimitedEdit,
    activeLease,
    isLeaseLoading: isRequestLoading,
    existingMedia,
    removeMediaItem,
  };
}
