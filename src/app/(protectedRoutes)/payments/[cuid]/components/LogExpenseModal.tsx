"use client";

import { useQuery } from "@tanstack/react-query";
import React, { ChangeEvent, useMemo } from "react";
import { propertyService } from "@services/property";
import { useFormattedInput } from "@hooks/useFormattedInput";
import {
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
  Select,
  Modal,
} from "@components/FormElements";

import { useLogExpenseForm } from "../hooks/useLogExpenseForm";

const CATEGORY_OPTIONS = [
  { label: "Repairs & Maintenance", value: "repairs_maintenance" },
  { label: "Utilities", value: "utilities" },
  { label: "Insurance", value: "insurance" },
  { label: "Property Tax", value: "property_tax" },
  { label: "Mortgage Interest", value: "mortgage_interest" },
  { label: "Management Fees", value: "management_fees" },
  { label: "Legal & Professional", value: "legal_professional" },
  { label: "Advertising", value: "advertising" },
  { label: "Cleaning", value: "cleaning" },
  { label: "Landscaping", value: "landscaping" },
  { label: "Supplies", value: "supplies" },
  { label: "Travel", value: "travel" },
  { label: "Depreciation", value: "depreciation" },
  { label: "Other", value: "other" },
];

const PAYMENT_METHOD_OPTIONS = [
  { label: "Cash", value: "cash" },
  { label: "Check", value: "check" },
  { label: "Card", value: "card" },
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Other", value: "other" },
];

interface LogExpenseModalProps {
  cuid: string;
  isOpen: boolean;
  onClose: () => void;
}

export const LogExpenseModal: React.FC<LogExpenseModalProps> = ({
  cuid,
  isOpen,
  onClose,
}) => {
  const { form, isSubmitting, handleSubmit, handleReset } = useLogExpenseForm(
    cuid,
    { onSuccess: onClose }
  );

  const values = form.values;

  const amountInput = useFormattedInput({
    value: values.amount,
    onChange: (dollars: number) => form.setFieldValue("amount", dollars),
    formatForDisplay: (val: number | undefined | null) =>
      val ? val.toFixed(2) : "",
    parseFromInput: (str: string) => parseFloat(str) || 0,
    validateInput: (str: string) => str === "" || /^\d*\.?\d{0,2}$/.test(str),
  });

  const { data: propertiesData } = useQuery({
    queryKey: ["expense-properties", cuid],
    queryFn: () => propertyService.getClientProperties(cuid),
    enabled: !!cuid && isOpen,
    staleTime: 5 * 60 * 1000,
  });

  const propertyOptions = useMemo(
    () =>
      ((propertiesData as any)?.items ?? []).map((p: any) => ({
        label: p.name,
        value: p._id,
      })),
    [propertiesData]
  );

  const handleClose = () => {
    handleReset();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium" destroyOnHidden>
      <Modal.Header title="Log Expense" onClose={handleClose} />
      <Modal.Content>
        <form
          id="log-expense-form"
          className="resource-form"
          onSubmit={handleSubmit}
        >
          <div className="form-fields">
            <FormField
              error={{
                msg: (form.errors.propertyId as string) ?? "",
                touched: form.isTouched("propertyId"),
              }}
            >
              <FormLabel htmlFor="propertyId" label="Property" required />
              <Select
                id="propertyId"
                name="propertyId"
                value={values.propertyId}
                placeholder="Select property"
                options={propertyOptions}
                searchable
                searchPlaceholder="Search properties..."
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue("propertyId", e.target.value)
                }
                disabled={isSubmitting}
              />
            </FormField>
          </div>

          <div className="form-row-2">
            <FormField
              error={{
                msg: (form.errors.category as string) ?? "",
                touched: form.isTouched("category"),
              }}
            >
              <FormLabel htmlFor="category" label="Category" required />
              <Select
                id="category"
                name="category"
                value={values.category}
                placeholder="Select category"
                options={CATEGORY_OPTIONS}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue("category", e.target.value)
                }
                disabled={isSubmitting}
              />
            </FormField>

            <FormField
              error={{
                msg: (form.errors.paymentMethod as string) ?? "",
                touched: form.isTouched("paymentMethod"),
              }}
            >
              <FormLabel
                htmlFor="paymentMethod"
                label="Payment Method"
                required
              />
              <Select
                id="paymentMethod"
                name="paymentMethod"
                value={values.paymentMethod}
                placeholder="Select method"
                options={PAYMENT_METHOD_OPTIONS}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue("paymentMethod", e.target.value)
                }
                disabled={isSubmitting}
              />
            </FormField>
          </div>

          <div className="form-row-2">
            <FormField
              error={{
                msg: (form.errors.date as string) ?? "",
                touched: form.isTouched("date"),
              }}
            >
              <FormLabel htmlFor="date" label="Date" required />
              <DatePicker
                id="date"
                name="date"
                value={values.date}
                onChange={(val) => form.setFieldValue("date", val)}
                disabled={isSubmitting}
                hasError={!!form.errors.date && form.isTouched("date")}
                placeholder="Select expense date"
              />
            </FormField>

            <FormField
              error={{
                msg: (form.errors.amount as string) ?? "",
                touched: form.isTouched("amount"),
              }}
            >
              <FormLabel htmlFor="amount" label="Amount (USD)" required />
              <FormInput
                type="text"
                id="amount"
                name="amount"
                value={amountInput.displayValue}
                onChange={amountInput.handleChange}
                onFocus={amountInput.handleFocus}
                onBlur={amountInput.handleBlur}
                placeholder="0.00"
                disabled={isSubmitting}
                hasError={!!form.errors.amount && form.isTouched("amount")}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg: (form.errors.description as string) ?? "",
                touched: form.isTouched("description"),
              }}
            >
              <FormLabel htmlFor="description" label="Description" required />
              <FormInput
                type="text"
                id="description"
                name="description"
                value={values.description}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("description", e.target.value)
                }
                placeholder="Brief description of the expense"
                disabled={isSubmitting}
                hasError={
                  !!form.errors.description && form.isTouched("description")
                }
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField error={{ msg: "", touched: false }}>
              <FormLabel htmlFor="vendor" label="Vendor" />
              <FormInput
                type="text"
                id="vendor"
                name="vendor"
                value={values.vendor ?? ""}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("vendor", e.target.value)
                }
                placeholder="Vendor or payee name"
                disabled={isSubmitting}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField error={{ msg: "", touched: false }}>
              <FormLabel htmlFor="notes" label="Notes" />
              <TextArea
                id="notes"
                name="notes"
                rows={3}
                value={values.notes ?? ""}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                  form.setFieldValue("notes", e.target.value)
                }
                placeholder="Additional notes (optional)"
                disabled={isSubmitting}
              />
            </FormField>
          </div>
        </form>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn btn-default"
          onClick={handleClose}
          type="button"
          disabled={isSubmitting}
        />
        <Button
          label={isSubmitting ? "Saving..." : "Log Expense"}
          className="btn btn-primary"
          type="submit"
          formId="log-expense-form"
          loading={isSubmitting}
          disabled={isSubmitting}
          icon={
            <i
              className={
                isSubmitting ? "bx bx-loader-alt bx-spin" : "bx bx-receipt"
              }
            />
          }
        />
      </Modal.Footer>
    </Modal>
  );
};
