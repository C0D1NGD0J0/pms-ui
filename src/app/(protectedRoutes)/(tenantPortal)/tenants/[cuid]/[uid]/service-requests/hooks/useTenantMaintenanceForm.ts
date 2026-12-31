import { useForm } from "@mantine/form";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useOwnedUnitPicker } from "@hooks/useFacility";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { useOptimisticMedia } from "@hooks/useOptimisticMedia";
import { useTenantActiveLease } from "@hooks/useTenantActiveLease";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useUnsavedChangesWarning } from "@hooks/useUnsavedChangesWarning";
import { getRequestMediaKey } from "@app/(protectedRoutes)/service_requests/[cuid]/utils/maintenanceMedia";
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
  unitPuid?: string | null;
  petsAllowed: boolean;
}

export function useTenantMaintenanceForm(cuid: string, uid: string) {
  const router = useRouter();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();
  // A new request has no cached detail yet — the detail page fetches it on mount
  const requestMedia = useOptimisticMedia({
    queryKey: getRequestMediaKey(cuid),
    invalidateKeys: [
      MAINTENANCE_QUERY_KEYS.getRequests(cuid),
      MAINTENANCE_QUERY_KEYS.getStats(cuid),
    ],
  });

  // Unit owners report issues with the unit they own; tenants with their leased unit
  const { isUnitOwner } = useUnifiedPermissions();
  const ownedUnits = useOwnedUnitPicker(cuid, isUnitOwner);

  const { activeLease: tenantLease, isLoading: isLeaseQueryLoading } =
    useTenantActiveLease(cuid, uid, !isUnitOwner);
  const isLeaseLoading = isUnitOwner
    ? ownedUnits.isLoading
    : isLeaseQueryLoading;

  const activeLease = useMemo<ActiveLeaseInfo | null>(() => {
    if (isUnitOwner) {
      const unit = ownedUnits.selectedUnit;
      if (!unit?.property.pid) return null;
      return {
        propertyId: unit.property.pid,
        propertyAddress: unit.property.address ?? unit.property.name ?? "",
        unitNumber: unit.unitNumber,
        unitPuid: unit.puid,
        petsAllowed: false,
      };
    }
    if (!tenantLease) return null;
    return {
      propertyId: tenantLease.property?.pid ?? "",
      propertyAddress: tenantLease.propertyAddress,
      unitNumber: tenantLease.unitNumber,
      unitPuid: tenantLease.unitPuid,
      petsAllowed: tenantLease.petsAllowed ?? false,
    };
  }, [tenantLease, isUnitOwner, ownedUnits.selectedUnit]);

  const form = useForm<MaintenanceCreateFormValues>({
    initialValues: defaultMaintenanceCreateValues,
    validateInputOnBlur: true,
    validate: zod4Resolver(maintenanceCreateSchema),
  });

  useUnsavedChangesWarning(form.isDirty());

  useEffect(() => {
    if (activeLease?.propertyId) {
      form.setFieldValue("propertyId", activeLease.propertyId);
      if (activeLease.unitPuid) {
        form.setFieldValue("unitId", activeLease.unitPuid);
      }
      form.setFieldValue("hasPets", activeLease.petsAllowed);
    }
  }, [activeLease?.propertyId, activeLease?.unitPuid]);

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
      router.push(
        mruid
          ? `/tenants/${cuid}/${uid}/service-requests/${mruid}`
          : `/tenants/${cuid}/${uid}/service-requests`
      );
    },
    onError: (error) =>
      handleMutationError(error, "Failed to submit the request."),
  });

  const handleSubmit = (mediaFiles?: File[]) => {
    if (!activeLease) {
      openNotification(
        "error",
        "No Active Lease",
        "You must have an active lease to submit a maintenance request."
      );
      return;
    }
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
    activeLease,
    isLeaseLoading,
    // Owners with more than one unit pick which unit the request is for
    unitOptions: isUnitOwner ? ownedUnits.unitOptions : [],
    selectedPuid: ownedUnits.selectedPuid,
    changeUnit: ownedUnits.selectUnit,
    isUnitOwner,
  };
}
