import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "@mantine/form";
import { useQuery, useMutation } from "@tanstack/react-query";
import { zodResolver } from "mantine-form-zod-resolver";
import { leaseService } from "@services/lease";
import { useNotification } from "@hooks/useNotification";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import {
  defaultMaintenanceCreateValues,
  maintenanceCreateSchema,
  MaintenanceCreateFormValues,
} from "@validations/maintenanceRequest.validations";

export type { MaintenanceCreateFormValues };

// Backend extends the list item with property.pid but it isn't in the TS interface yet
interface LeaseListItemWithPid {
  status: string;
  propertyAddress: string;
  unitNumber?: string | null;
  property?: { pid?: string };
}

interface ActiveLeaseInfo {
  propertyId: string;
  propertyAddress: string;
  unitNumber?: string | null;
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useTenantMaintenanceForm(cuid: string, uid: string) {
  const router = useRouter();
  const { openNotification } = useNotification();

  const { data: leaseData, isLoading: isLeaseLoading } = useQuery({
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, { tenantId: uid }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, { tenantId: uid } as any),
    enabled: !!cuid && !!uid,
    throwOnError: false,
  });

  const activeLease = useMemo<ActiveLeaseInfo | null>(() => {
    const rawData = leaseData as { items?: LeaseListItemWithPid[] } | undefined;
    const items = rawData?.items ?? [];
    const found = items.find((l) => l.status === LeaseStatusEnum.ACTIVE);
    if (!found) return null;
    return {
      propertyId: found.property?.pid ?? "",
      propertyAddress: found.propertyAddress,
      unitNumber: found.unitNumber,
    };
  }, [leaseData]);

  const form = useForm<MaintenanceCreateFormValues>({
    initialValues: defaultMaintenanceCreateValues,
    validateInputOnBlur: true,
    validateInputOnChange: true,
    validate: zodResolver(maintenanceCreateSchema),
  });

  // Pre-fill property from active lease once it loads
  useEffect(() => {
    if (activeLease?.propertyId) {
      form.setFieldValue("propertyId", activeLease.propertyId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLease?.propertyId]);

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
          ? `/tenants/${uid}/service-requests/${mruid}`
          : `/tenants/${uid}/service-requests`
      );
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
      mutation.mutate({ values: form.values, mediaFiles });
    }
  };

  return {
    form,
    handleSubmit,
    isSubmitting: mutation.isPending,
    activeLease,
    isLeaseLoading,
  };
}
