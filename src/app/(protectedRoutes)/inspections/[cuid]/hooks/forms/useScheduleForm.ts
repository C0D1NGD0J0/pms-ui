"use client";

import { useMemo } from "react";
import { useForm } from "@mantine/form";
import { zodResolver } from "mantine-form-zod-resolver";
import {
  scheduleInspectionSchema,
  ScheduleInspectionValues,
} from "@validations/inspection.validations";

const MOCK_LEASE_OPTIONS = [
  {
    value: "lease-10",
    label: "John Smith - 123 Oak St, Unit 2B",
    property: "Oakwood Apartments",
    unit: "2B",
    tenant: "John Smith",
    depositAmount: 2400,
  },
  {
    value: "lease-11",
    label: "Emily Davis - 456 Maple Ave, Unit 5A",
    property: "Maple Ridge Condos",
    unit: "5A",
    tenant: "Emily Davis",
    depositAmount: 1800,
  },
  {
    value: "lease-12",
    label: "Lisa Wilson - 789 Pine Rd, Unit 3C",
    property: "Pine Valley Homes",
    unit: "3C",
    tenant: "Lisa Wilson",
    depositAmount: 3200,
  },
];

const MOCK_INSPECTOR_OPTIONS = [
  { value: "staff-1", label: "James Carter" },
  { value: "staff-2", label: "Sarah Miller" },
  { value: "staff-3", label: "Mark Thompson" },
];

const defaultValues: ScheduleInspectionValues = {
  type: "",
  leaseId: "",
  scheduledDate: "",
  inspectorId: "",
  notes: "",
  refundDeposit: false,
};

export function useScheduleForm() {
  const form = useForm<ScheduleInspectionValues>({
    initialValues: defaultValues,
    validate: zodResolver(scheduleInspectionSchema),
  });

  const selectedLeaseInfo = useMemo(
    () => MOCK_LEASE_OPTIONS.find((o) => o.value === form.values.leaseId),
    [form.values.leaseId]
  );

  const resetForm = () => {
    form.reset();
  };

  return {
    form,
    selectedLeaseInfo,
    leaseOptions: MOCK_LEASE_OPTIONS,
    inspectorOptions: MOCK_INSPECTOR_OPTIONS,
    resetForm,
  };
}
