import React, { useState, useMemo, useEffect } from "react";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { SelectOptionGroup } from "@components/FormElements";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { PaymentRecordType } from "@interfaces/payment.interface";

export const useCreatePaymentTab = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const [selectedValue, setSelectedValue] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentRecordType>(
    PaymentRecordType.RENT
  );
  const [dueDate, setDueDate] = useState("");
  const [daysLate, setDaysLate] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    const timer = setTimeout(() => {
      setErrors({});
      setTouched({});
    }, 7000);
    return () => clearTimeout(timer);
  }, [errors]);

  const { data: leasesData } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getActiveLeases(cuid),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, {
        filter: { status: "active" },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

  const leases: any[] = Array.isArray(leasesData)
    ? leasesData
    : (leasesData as any)?.data || [];

  const groupedOptions: SelectOptionGroup[] = useMemo(() => {
    if (leases.length === 0) return [];
    return [
      {
        label: "Active Leases",
        options: leases.map((lease: any) => ({
          label: `${lease.tenantName || "Unknown"} — ${lease.propertyAddress || "Unknown Property"}${lease.unitNumber ? ` · Unit ${lease.unitNumber}` : ""}`,
          value: `lease:${lease.luid}`,
        })),
      },
    ];
  }, [leases]);

  const { mutate: createPayment, isPending: isCreating } = useMutation({
    mutationFn: (data: any) => paymentService.createRentPayment(cuid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
      });
      openNotification(
        "success",
        "Payment Request Created",
        "The payment request has been created and sent to the tenant."
      );
      handleReset();
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to create payment request. Please try again.";
      openNotification("error", "Payment Request Failed", msg);
    },
  });

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!selectedValue) newErrors.selectedValue = "Lease or tenant is required";
    if (!paymentType) newErrors.paymentType = "Payment type is required";
    if (!dueDate) newErrors.dueDate = "Due date is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleReset = () => {
    setSelectedValue("");
    setPaymentType(PaymentRecordType.RENT);
    setDueDate("");
    setDaysLate("");
    setNotes("");
    setErrors({});
    setTouched({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    setTouched({
      selectedValue: true,
      paymentType: true,
      dueDate: true,
    });

    if (!validate()) return;

    const payload: any = {
      paymentType,
      dueDate: new Date(dueDate).toISOString(),
    };

    const [, id] = selectedValue.split(":");
    payload.leaseId = id;
    const lease = leases.find((l: any) => l.luid === id);
    if (lease?.tenantUid) payload.tenantId = lease.tenantUid;

    if (paymentType === PaymentRecordType.RENT && dueDate) {
      const dueDateObj = new Date(dueDate);
      payload.period = {
        month: dueDateObj.getMonth() + 1,
        year: dueDateObj.getFullYear(),
      };
    }

    if (daysLate && Number(daysLate) > 0) payload.daysLate = Number(daysLate);
    if (notes) payload.notes = notes;

    createPayment(payload);
  };

  const setField = {
    selectedValue: (val: string) => {
      setSelectedValue(val);
      setTouched((t) => ({ ...t, selectedValue: true }));
    },
    paymentType: (val: PaymentRecordType) => {
      setPaymentType(val);
      setTouched((t) => ({ ...t, paymentType: true }));
    },
    dueDate: (val: string) => {
      setDueDate(val);
      setTouched((t) => ({ ...t, dueDate: true }));
    },
    daysLate: setDaysLate,
    notes: setNotes,
  };

  return {
    // form state
    selectedValue,
    paymentType,
    dueDate,
    daysLate,
    notes,
    errors,
    touched,
    // derived
    groupedOptions,
    isCreating,
    // handlers
    setField,
    handleSubmit,
    handleReset,
  };
};
