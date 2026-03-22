"use client";

import React, { ChangeEvent } from "react";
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
  const {
    selectedValue,
    paymentType,
    dueDate,
    daysLate,
    notes,
    errors,
    touched,
    groupedOptions,
    isCreating,
    setField,
    handleSubmit,
    handleReset,
  } = useCreatePaymentTab(cuid);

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
            <FormLabel
              htmlFor="leaseOrTenant"
              label="Lease or Tenant"
              required
            />
            <Select
              id="leaseOrTenant"
              name="leaseOrTenant"
              value={selectedValue}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setField.selectedValue(e.target.value)
              }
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setField.paymentType(e.target.value as PaymentRecordType)
              }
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
              onChange={(e) => setField.dueDate(e.target.value)}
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
                onChange={(e) => setField.daysLate(e.target.value)}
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
              onChange={(e) => setField.notes(e.target.value)}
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
