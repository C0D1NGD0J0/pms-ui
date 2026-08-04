"use client";

import { useForm } from "@mantine/form";
import { useEffect, useMemo } from "react";
import { useAuth } from "@store/auth.store";
import { userService } from "@services/users";
import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { propertyService } from "@services/property";
import { zodResolver } from "mantine-form-zod-resolver";
import { propertyUnitService } from "@services/propertyUnit";
import { InspectionType } from "@interfaces/inspection.interface";
import { differenceInDays, parseISO, addDays, format } from "date-fns";
import { DEFAULT_GRACE_PERIOD_DAYS, LEASE_QUERY_KEYS } from "@utils/constants";
import {
  scheduleInspectionSchema,
  ScheduleInspectionValues,
} from "@validations/inspection.validations";

const defaultValues: ScheduleInspectionValues = {
  type: "",
  leaseId: "",
  propertyId: "",
  propertyUnitId: "",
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
        filter: { role: ["super-admin", "manager", "admin", "staff"] },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

  const { data: propertiesData } = useQuery({
    queryKey: ["inspection-properties", cuid],
    queryFn: async () => {
      const res = await propertyService.getClientProperties(cuid);
      return res?.items || [];
    },
    enabled: !!cuid,
    staleTime: 5 * 60 * 1000,
  });

  const propertyOptions = (propertiesData ?? []).map((p: any) => ({
    value: p.pid,
    label: p.name,
  }));

  const selectedPropertyPid = form.values.propertyId || "";

  const { data: unitsData } = useQuery({
    queryKey: ["inspection-units", cuid, selectedPropertyPid],
    queryFn: async () => {
      const res = await propertyUnitService.getPropertyUnits(
        cuid,
        selectedPropertyPid
      );
      return res?.items || [];
    },
    enabled: !!cuid && !!selectedPropertyPid && !form.values.leaseId,
    staleTime: 5 * 60 * 1000,
  });

  const selectedProperty = (propertiesData ?? []).find(
    (p: any) => p.pid === selectedPropertyPid
  );

  const showUnitField =
    !!selectedPropertyPid &&
    !!selectedProperty &&
    (selectedProperty as any).maxAllowedUnits > 1;

  const unitOptions = (unitsData ?? []).map((u: any) => ({
    value: u.puid,
    label: u.unitNumber,
  }));

  const leaseOptions = useMemo(() => {
    const items = (leaseData as any)?.items ?? [];
    return items.map((lease: any) => ({
      value: lease.luid || lease._id,
      label: `${lease.tenant?.fullName || "Unknown"} — ${lease.propertyAddress || lease.property?.name || "Unknown"}${lease.unitNumber ? `, Unit ${lease.unitNumber}` : ""}`,
      property: lease.propertyAddress || lease.property?.name || "",
      unit: lease.unitNumber || "",
      tenant: lease.tenant?.fullName || "",
      depositAmount: lease.fees?.securityDeposit || 0,
      endDate: lease.endDate || null,
      startDate: lease.startDate || null,
      gracePeriodDays: lease.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS,
      managedByUid: lease.property?.managedByUid || null,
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

  // Filter available inspection types based on lease state
  const availableTypeOptions = useMemo(() => {
    if (!selectedLeaseInfo) {
      return [{ value: InspectionType.ROUTINE, label: "Routine" }];
    }

    const endDate = selectedLeaseInfo.endDate;
    if (!endDate) {
      return [
        { value: InspectionType.MOVE_IN, label: "Move-In" },
        { value: InspectionType.ROUTINE, label: "Routine" },
      ];
    }

    const daysUntilExpiry = differenceInDays(parseISO(endDate), new Date());
    const gracePeriodDays =
      selectedLeaseInfo.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
    const isNearExpiry = daysUntilExpiry <= 30;
    const isInGracePeriod =
      daysUntilExpiry < 0 && Math.abs(daysUntilExpiry) <= gracePeriodDays;

    if (isNearExpiry || isInGracePeriod) {
      return [
        { value: InspectionType.MOVE_OUT, label: "Move-Out" },
        { value: InspectionType.ROUTINE, label: "Routine" },
      ];
    }

    return [
      { value: InspectionType.MOVE_IN, label: "Move-In" },
      { value: InspectionType.ROUTINE, label: "Routine" },
    ];
  }, [selectedLeaseInfo]);

  // Reset type when the selected lease changes and current type is no longer valid
  useEffect(() => {
    if (!form.values.type) return;
    const isValid = availableTypeOptions.some(
      (o) => o.value === form.values.type
    );
    if (!isValid) {
      form.setFieldValue("type", "");
    }
  }, [availableTypeOptions, form.values.type]);

  // Auto-default inspector to property manager when a lease is selected
  useEffect(() => {
    if (!selectedLeaseInfo?.managedByUid) return;
    if (form.values.inspectorId) return;

    const managerExists = inspectorOptions.some(
      (o: any) => o.value === selectedLeaseInfo.managedByUid
    );
    if (managerExists) {
      form.setFieldValue("inspectorId", selectedLeaseInfo.managedByUid);
    }
  }, [
    selectedLeaseInfo?.managedByUid,
    inspectorOptions,
    form.values.inspectorId,
  ]);

  // Clear unit selection when property changes
  useEffect(() => {
    if (form.values.propertyId) {
      form.setFieldValue("propertyUnitId", "");
    }
  }, [form.values.propertyId]);

  // Compute max selectable date based on inspection type + lease dates
  const maxDate = useMemo(() => {
    if (!selectedLeaseInfo?.endDate) return null;

    const leaseEnd = parseISO(selectedLeaseInfo.endDate);
    const type = form.values.type;

    if (type === InspectionType.MOVE_OUT) {
      return format(
        addDays(leaseEnd, selectedLeaseInfo.gracePeriodDays),
        "yyyy-MM-dd"
      );
    }

    if (type === InspectionType.ROUTINE) {
      return format(leaseEnd, "yyyy-MM-dd");
    }

    return null;
  }, [
    selectedLeaseInfo?.endDate,
    selectedLeaseInfo?.gracePeriodDays,
    form.values.type,
  ]);

  // Clear scheduled date if it now falls outside the allowed range
  useEffect(() => {
    if (!maxDate || !form.values.scheduledDate) return;
    if (form.values.scheduledDate > maxDate) {
      form.setFieldValue("scheduledDate", "");
    }
  }, [maxDate, form.values.scheduledDate]);

  const resetForm = () => {
    form.reset();
  };

  return {
    form,
    selectedLeaseInfo,
    leaseOptions,
    inspectorOptions,
    availableTypeOptions,
    propertyOptions,
    unitOptions,
    showUnitField,
    maxDate,
    resetForm,
  };
}
