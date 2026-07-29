"use client";

import { useMemo } from "react";
import { useForm } from "@mantine/form";
import { useAuth } from "@store/auth.store";
import { userService } from "@services/users";
import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { zodResolver } from "mantine-form-zod-resolver";
import {
  scheduleInspectionSchema,
  ScheduleInspectionValues,
} from "@validations/inspection.validations";

const defaultValues: ScheduleInspectionValues = {
  type: "",
  leaseId: "",
  scheduledDate: "",
  inspectorId: "",
  notes: "",
  refundDeposit: false,
};

export function useScheduleForm() {
  const { client } = useAuth();
  const cuid = client?.cuid || "";

  const form = useForm<ScheduleInspectionValues>({
    initialValues: defaultValues,
    validate: zodResolver(scheduleInspectionSchema),
  });

  // Ceiling of 100 covers most clients; migrate to useInfiniteSelectOptions
  // if a client exceeds this limit in production.
  const { data: leaseData } = useQuery({
    queryKey: LEASE_QUERY_KEYS.getFilteredLeases(cuid, { status: "active" }),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, {
        filter: { status: "active" },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

  const { data: staffData } = useQuery({
    queryKey: ["inspection-inspectors", cuid],
    queryFn: () =>
      userService.getFilteredUsers(cuid, {
        filter: { role: ["manager", "admin", "staff"] },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

  const leaseOptions = useMemo(() => {
    const items = (leaseData as any)?.data?.items ?? [];
    return items.map((lease: any) => ({
      value: lease.luid || lease._id,
      label: `${lease.tenantName || "Unknown"} — ${lease.propertyAddress || lease.property?.title || "Unknown"}${lease.unitNumber ? `, Unit ${lease.unitNumber}` : ""}`,
      property: lease.propertyAddress || lease.property?.title || "",
      unit: lease.unitNumber || "",
      tenant: lease.tenantName || "",
      depositAmount: lease.fees?.securityDeposit || 0,
    }));
  }, [leaseData]);

  const inspectorOptions = useMemo(() => {
    const items = staffData?.items ?? [];
    return items.map((user: any) => ({
      value: user.uid || user._id,
      label:
        `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
        user.displayName ||
        user.email,
    }));
  }, [staffData]);

  const selectedLeaseInfo = useMemo(
    () => leaseOptions.find((o: any) => o.value === form.values.leaseId),
    [form.values.leaseId, leaseOptions]
  );

  const resetForm = () => {
    form.reset();
  };

  return {
    form,
    selectedLeaseInfo,
    leaseOptions,
    inspectorOptions,
    resetForm,
  };
}
