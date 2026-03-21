import { ChangeEvent, useState, useMemo } from "react";
import { useAuth } from "@store/auth.store";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { getCurrencyInfo } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import { SelectOptionGroup } from "@components/FormElements";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentMethod,
} from "@interfaces/payment.interface";

export const useRecordPaymentForm = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { client } = useAuth();
  const currencySymbol = getCurrencyInfo(
    (client as any)?.settings?.currency || "USD"
  ).symbol;

  const [selectedValue, setSelectedValue] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentRecordType>(
    PaymentRecordType.RENT
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    PaymentMethod.CASH
  );
  const [status, setStatus] = useState<PaymentRecordStatus>(
    PaymentRecordStatus.PAID
  );
  const [baseAmount, setBaseAmount] = useState("");
  const [processingFee, setProcessingFee] = useState("0");
  const [paidAt, setPaidAt] = useState("");
  const [description, setDescription] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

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

  const totalAmount =
    Number(baseAmount || 0) + Number(processingFee || 0);

  const { mutate: recordPayment, isPending: isRecording } = useMutation({
    mutationFn: (formData: FormData) =>
      paymentService.recordManualPayment(cuid, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
      });
      openNotification(
        "success",
        "Payment Recorded",
        "Manual payment has been recorded successfully."
      );
      handleReset();
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to record payment. Please try again.";
      openNotification("error", "Payment Failed", msg);
    },
  });

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!selectedValue) newErrors.selectedValue = "Lease is required";
    if (!paymentType) newErrors.paymentType = "Payment type is required";
    if (!paymentMethod) newErrors.paymentMethod = "Payment method is required";
    if (!status) newErrors.status = "Payment status is required";
    if (!baseAmount || Number(baseAmount) <= 0)
      newErrors.baseAmount = "Base amount must be greater than 0";
    if (processingFee && Number(processingFee) < 0)
      newErrors.processingFee = "Processing fee cannot be negative";
    if (!paidAt) newErrors.paidAt = "Payment date is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setReceiptFile(e.target.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    setTouched({
      selectedValue: true,
      paymentType: true,
      paymentMethod: true,
      status: true,
      baseAmount: true,
      processingFee: true,
      paidAt: true,
    });

    if (!validate()) return;

    const formData = new FormData();

    const [, id] = selectedValue.split(":");
    formData.append("leaseId", id);
    const lease = leases.find((l: any) => l.luid === id);
    if (lease?.tenantUid) {
      formData.append("tenantId", lease.tenantUid);
    }

    formData.append("paymentType", paymentType);
    formData.append("paymentMethod", paymentMethod);
    formData.append("status", status);
    formData.append("baseAmount", (Number(baseAmount) * 100).toString());
    formData.append("processingFee", (Number(processingFee) * 100).toString());
    formData.append("paidAt", new Date(paidAt).toISOString());

    if (paymentType === PaymentRecordType.RENT && paidAt) {
      const paymentDate = new Date(paidAt);
      formData.append("period[month]", (paymentDate.getMonth() + 1).toString());
      formData.append("period[year]", paymentDate.getFullYear().toString());
    }

    if (description) formData.append("description", description);
    if (receiptFile) formData.append("receipt.file", receiptFile);

    recordPayment(formData);
  };

  const handleReset = () => {
    setSelectedValue("");
    setPaymentType(PaymentRecordType.RENT);
    setPaymentMethod(PaymentMethod.CASH);
    setStatus(PaymentRecordStatus.PAID);
    setBaseAmount("");
    setProcessingFee("0");
    setPaidAt("");
    setDescription("");
    setReceiptFile(null);
    setErrors({});
    setTouched({});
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
    paymentMethod: (val: PaymentMethod) => {
      setPaymentMethod(val);
      setTouched((t) => ({ ...t, paymentMethod: true }));
    },
    status: (val: PaymentRecordStatus) => {
      setStatus(val);
      setTouched((t) => ({ ...t, status: true }));
    },
    baseAmount: (val: string) => {
      setBaseAmount(val);
      setTouched((t) => ({ ...t, baseAmount: true }));
    },
    processingFee: (val: string) => {
      setProcessingFee(val);
      setTouched((t) => ({ ...t, processingFee: true }));
    },
    paidAt: (val: string) => {
      setPaidAt(val);
      setTouched((t) => ({ ...t, paidAt: true }));
    },
    description: setDescription,
    receiptFile: (val: File | null) => setReceiptFile(val),
  };

  return {
    // form state
    selectedValue,
    paymentType,
    paymentMethod,
    status,
    baseAmount,
    processingFee,
    paidAt,
    description,
    receiptFile,
    errors,
    touched,
    // derived
    groupedOptions,
    totalAmount,
    currencySymbol,
    isRecording,
    // handlers
    setField,
    handleFileChange,
    handleSubmit,
    handleReset,
  };
};
