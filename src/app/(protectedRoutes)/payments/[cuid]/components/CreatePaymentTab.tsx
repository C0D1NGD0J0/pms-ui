"use client";

import React, { ChangeEvent, useEffect, useState } from "react";
import { PaymentRecordType } from "@interfaces/payment.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
  Select,
} from "@components/FormElements";

import { useCreatePaymentTab } from "../hooks/useCreatePaymentTab";

interface CreatePaymentTabProps {
  cuid: string;
}

const PAYMENT_TYPE_OPTIONS = [
  { label: "Rent", value: PaymentRecordType.RENT },
  { label: "Maintenance", value: PaymentRecordType.MAINTENANCE },
  { label: "Late Fee", value: PaymentRecordType.LATE_FEE },
];

export const CreatePaymentTab: React.FC<CreatePaymentTabProps> = ({ cuid }) => {
  const { groupedOptions, leases, createPayment, isCreating } =
    useCreatePaymentTab(cuid);

  const [selectedValue, setSelectedValue] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentRecordType>(
    PaymentRecordType.RENT
  );
  const [dueDate, setDueDate] = useState("");
  const [daysLate, setDaysLate] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Auto-clear validation errors after 7 seconds so they don't obscure labels
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    const timer = setTimeout(() => {
      setErrors({});
      setTouched({});
    }, 7000);
    return () => clearTimeout(timer);
  }, [errors]);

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

    const [type, id] = selectedValue.split(":");
    if (type === "lease") {
      payload.luid = id;
      const lease = leases.find((l) => l.luid === id);
      if (lease?.tenant?.uid) payload.tenant = lease.tenant.uid;
    } else if (type === "tenant") {
      payload.tenant = id;
    }

    if (paymentType === PaymentRecordType.RENT && dueDate) {
      const dueDateObj = new Date(dueDate);
      payload.period = {
        month: dueDateObj.getMonth() + 1,
        year: dueDateObj.getFullYear(),
      };
    }

    if (daysLate && Number(daysLate) > 0) payload.daysLate = Number(daysLate);
    if (notes) payload.notes = notes;

    createPayment(payload, { onSuccess: handleReset });
  };

  return (
    <div className="create-payment-tab">
      <div className="modal-notice">
        <i className="bx bx-info-circle"></i>
        <p>
          Request payment from your tenant. An invoice will be sent via email
          and can be paid online through your payment processor.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-fields">
          <FormField
            error={{
              msg: errors.selectedValue || "",
              touched: touched.selectedValue || false,
            }}
          >
            <FormLabel htmlFor="leaseOrTenant" label="Lease or Tenant" required />
            <Select
              id="leaseOrTenant"
              name="leaseOrTenant"
              value={selectedValue}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                setSelectedValue(e.target.value);
                setTouched({ ...touched, selectedValue: true });
              }}
              grouped={true}
              groupedOptions={groupedOptions}
              searchable={true}
              options={[]}
              placeholder="Search leases or tenants..."
              disabled={isCreating}
            />
          </FormField>
        </div>

        <div className="form-row-2">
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
            <small className="field-hint">When payment is due</small>
          </FormField>
        </div>

        {paymentType === PaymentRecordType.RENT && dueDate && (
          <div className="form-fields">
            <div className="modal-notice">
              <i className="bx bx-info-circle"></i>
              <span>
                Billing period will be set to{" "}
                {new Date(dueDate).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}{" "}
                based on due date
              </span>
            </div>
          </div>
        )}

        {paymentType === PaymentRecordType.RENT && (
          <div className="form-fields">
            <FormField error={{ msg: "", touched: false }}>
              <FormLabel htmlFor="daysLate" label="Days Late (Optional)" />
              <FormInput
                type="number"
                id="daysLate"
                name="daysLate"
                value={daysLate}
                onChange={(e) => setDaysLate(e.target.value)}
                placeholder="0"
                min="0"
                disabled={isCreating}
                hasError={false}
              />
              <small className="field-hint">
                Number of days late (triggers late fee calculation)
              </small>
            </FormField>
          </div>
        )}

        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="notes" label="Notes (Optional)" />
            <TextArea
              id="notes"
              name="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes or instructions for the tenant"
              disabled={isCreating}
            />
          </FormField>
        </div>

        <div className="send-signature-info">
          <div className="info-icon">
            <i className="bx bx-envelope"></i>
          </div>
          <p className="info-text">
            <strong>What happens next:</strong> A payment request will be
            created and emailed to the tenant. They can pay online using their
            preferred payment method. You&apos;ll be notified once the payment
            is received.
          </p>
        </div>

        <div className="form-actions">
          <div className="btn-group">
            <Button
              type="button"
              label="Reset"
              className="btn-default"
              onClick={handleReset}
              icon={<i className="bx bx-refresh"></i>}
              disabled={isCreating}
            />
            <Button
              type="submit"
              className="btn-success"
              label={isCreating ? "Creating..." : "Create Payment Request"}
              icon={
                <i
                  className={
                    isCreating ? "bx bx-loader-alt bx-spin" : "bx bx-receipt"
                  }
                ></i>
              }
              disabled={isCreating}
            />
          </div>
        </div>
      </form>
    </div>
  );
};
