"use client";

import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import React, { ChangeEvent, useState } from "react";
import { useNotification } from "@hooks/useNotification";
import { PaymentRecordType } from "@interfaces/payment.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
  Select,
  Modal,
} from "@components/FormElements";

interface CreatePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  cuid: string;
}

const PAYMENT_TYPE_OPTIONS = [
  { label: "Rent", value: PaymentRecordType.RENT },
  { label: "Maintenance", value: PaymentRecordType.MAINTENANCE },
  { label: "Late Fee", value: PaymentRecordType.LATE_FEE },
];

export const CreatePaymentModal: React.FC<CreatePaymentModalProps> = ({
  isOpen,
  onClose,
  cuid,
}) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const [leaseId, setLeaseId] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentRecordType>(
    PaymentRecordType.RENT
  );
  const [dueDate, setDueDate] = useState("");
  const [daysLate, setDaysLate] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Fetch active leases to populate the lease selector
  const { data: leasesData, isLoading: isLoadingLeases } = useQuery({
    queryKey: ["leases", cuid, "active"],
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, {
        filter: { status: "active" },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: isOpen && !!cuid,
  });

  const leases: any[] = Array.isArray(leasesData)
    ? leasesData
    : (leasesData as any)?.data || [];

  const leaseOptions = leases.map((lease: any) => ({
    label: `${lease.tenant?.fullName || "Unknown"} — ${lease.property?.name || ""}`,
    value: lease.luid,
  }));

  const { mutate: createPayment, isPending: isCreating } = useMutation({
    mutationFn: (data: any) => paymentService.createRentPayment(cuid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments", cuid] });
      queryClient.invalidateQueries({ queryKey: ["payment-stats", cuid] });
      openNotification("success", "Payment Recorded", "The payment has been recorded successfully.");
      handleClose();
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

    if (!leaseId) newErrors.leaseId = "Lease is required";
    if (!paymentType) newErrors.paymentType = "Payment type is required";
    if (!dueDate) newErrors.dueDate = "Due date is required";
    if (
      paymentType === PaymentRecordType.LATE_FEE &&
      daysLate &&
      Number(daysLate) < 0
    ) {
      newErrors.daysLate = "Days late must be 0 or greater";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    setTouched({ leaseId: true, paymentType: true, dueDate: true });
    if (!validate()) return;

    createPayment({
      leaseId,
      tenantId: leases.find((l: any) => l.luid === leaseId)?.tenant?.uid || "",
      paymentType,
      dueDate: new Date(dueDate).toISOString(),
      daysLate:
        paymentType === PaymentRecordType.LATE_FEE && daysLate
          ? Number(daysLate)
          : undefined,
      description: description || undefined,
    });
  };

  const handleClose = () => {
    setLeaseId("");
    setPaymentType(PaymentRecordType.RENT);
    setDueDate("");
    setDaysLate("");
    setDescription("");
    setErrors({});
    setTouched({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium">
      <Modal.Header title="Record Payment" onClose={handleClose} />
      <Modal.Content>
        <div className="form-fields">
          <FormField
            error={{
              msg: errors.leaseId || "",
              touched: touched.leaseId || false,
            }}
          >
            <FormLabel htmlFor="leaseId" label="Lease" required />
            <Select
              id="leaseId"
              name="leaseId"
              value={leaseId}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                setLeaseId(e.target.value);
                setTouched({ ...touched, leaseId: true });
              }}
              options={leaseOptions}
              placeholder={
                isLoadingLeases ? "Loading leases..." : "Select a lease"
              }
              disabled={isCreating || isLoadingLeases}
            />
            <small className="field-hint">
              Amount is calculated automatically from the lease
            </small>
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.paymentType || "",
              touched: touched.paymentType || false,
            }}
          >
            <FormLabel htmlFor="paymentType" label="Payment Type" required />
            <Select
              id="paymentType"
              name="paymentType"
              value={paymentType}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                setPaymentType(e.target.value as PaymentRecordType);
                setTouched({ ...touched, paymentType: true });
              }}
              options={PAYMENT_TYPE_OPTIONS}
              disabled={isCreating}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: errors.dueDate || "",
              touched: touched.dueDate || false,
            }}
          >
            <FormLabel htmlFor="dueDate" label="Due Date" required />
            <FormInput
              type="date"
              id="dueDate"
              name="dueDate"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                setTouched({ ...touched, dueDate: true });
              }}
              disabled={isCreating}
              hasError={!!errors.dueDate && touched.dueDate}
            />
          </FormField>
        </div>

        {paymentType === PaymentRecordType.LATE_FEE && (
          <div className="form-fields">
            <FormField
              error={{
                msg: errors.daysLate || "",
                touched: touched.daysLate || false,
              }}
            >
              <FormLabel htmlFor="daysLate" label="Days Late" />
              <FormInput
                type="number"
                id="daysLate"
                name="daysLate"
                value={daysLate}
                onChange={(e) => {
                  setDaysLate(e.target.value);
                  setTouched({ ...touched, daysLate: true });
                }}
                min="0"
                placeholder="0"
                disabled={isCreating}
                hasError={!!errors.daysLate && touched.daysLate}
              />
              <small className="field-hint">
                Used to calculate the late fee amount
              </small>
            </FormField>
          </div>
        )}

        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="description" label="Description (Optional)" />
            <TextArea
              id="description"
              name="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. February 2026 rent payment"
              disabled={isCreating}
            />
          </FormField>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label="Cancel"
          className="btn-default"
          onClick={handleClose}
          icon={<i className="bx bx-x"></i>}
          disabled={isCreating}
        />
        <Button
          type="button"
          className="btn-success"
          label={isCreating ? "Recording..." : "Record Payment"}
          icon={
            <i
              className={
                isCreating ? "bx bx-loader-alt bx-spin" : "bx bx-check"
              }
            ></i>
          }
          onClick={handleSubmit}
          disabled={isCreating}
        />
      </Modal.Footer>
    </Modal>
  );
};
