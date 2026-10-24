"use client";

import { useForm } from "@mantine/form";
import { expenseService } from "@services/expense";
import { getApiErrorMessage } from "@utils/helpers";
import React, { ChangeEvent, useEffect } from "react";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import type { CreateExpensePayload, ExpenseItem } from "@src/interfaces";
import { centsToDollarAmount, dollarsToCents } from "@utils/currencyMapper";
import {
  formatCurrencyDisplay,
  validateCurrencyInput,
  parseCurrencyInput,
  useFormattedInput,
} from "@hooks/useFormattedInput";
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

import { EXPENSE_QUERY_KEYS } from "../../../hooks/useExpenses";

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

interface EditExpenseModalProps {
  cuid: string;
  expense: ExpenseItem;
  isOpen: boolean;
  onClose: () => void;
}

export const EditExpenseModal: React.FC<EditExpenseModalProps> = ({
  cuid,
  expense,
  isOpen,
  onClose,
}) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const form = useForm({
    initialValues: {
      category: "",
      date: "",
      amount: 0,
      description: "",
      vendor: "",
      paymentMethod: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (isOpen && expense) {
      form.setValues({
        category: expense.category,
        date: expense.date?.split("T")[0] || "",
        amount: centsToDollarAmount(expense.amount),
        description: expense.description,
        vendor: expense.vendor || "",
        paymentMethod: expense.paymentMethod,
        notes: expense.notes?.text || "",
      });
    }
  }, [isOpen, expense?.expuid, expense?.updatedAt]);

  const amountInput = useFormattedInput({
    value: form.values.amount,
    onChange: (dollars: number) => form.setFieldValue("amount", dollars),
    formatForDisplay: formatCurrencyDisplay,
    parseFromInput: parseCurrencyInput,
    validateInput: validateCurrencyInput,
  });

  const { mutate: updateExpense, isPending: isUpdating } = useMutation({
    mutationFn: (data: Partial<CreateExpensePayload>) =>
      expenseService.updateExpense(cuid, expense.expuid, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["expense", cuid, expense.expuid],
      });
      await queryClient.invalidateQueries({
        queryKey: EXPENSE_QUERY_KEYS.base(cuid),
      });
      openNotification(
        "success",
        "Expense Updated",
        "Expense has been updated successfully."
      );
      onClose();
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Update Failed",
        getApiErrorMessage(error, "Failed to update expense.")
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = form.values;
    updateExpense({
      category: v.category,
      date: v.date,
      amount: dollarsToCents(v.amount),
      description: v.description,
      vendor: v.vendor || undefined,
      paymentMethod: v.paymentMethod,
      notes: v.notes ? { html: `<p>${v.notes}</p>`, text: v.notes } : undefined,
    });
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="medium" destroyOnHidden>
      <Modal.Header title="Edit Expense" onClose={handleClose} />
      <Modal.Content>
        <form
          id="edit-expense-form"
          className="resource-form"
          onSubmit={handleSubmit}
        >
          <div className="form-row-2">
            <FormField
              error={{
                msg: "",
                touched: false,
              }}
            >
              <FormLabel htmlFor="edit-category" label="Category" required />
              <Select
                id="edit-category"
                name="category"
                value={form.values.category}
                placeholder="Select category"
                options={CATEGORY_OPTIONS}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue("category", e.target.value)
                }
                disabled={isUpdating}
              />
            </FormField>

            <FormField
              error={{
                msg: "",
                touched: false,
              }}
            >
              <FormLabel
                htmlFor="edit-paymentMethod"
                label="Payment Method"
                required
              />
              <Select
                id="edit-paymentMethod"
                name="paymentMethod"
                value={form.values.paymentMethod}
                placeholder="Select method"
                options={PAYMENT_METHOD_OPTIONS}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue("paymentMethod", e.target.value)
                }
                disabled={isUpdating}
              />
            </FormField>
          </div>

          <div className="form-row-2">
            <FormField
              error={{
                msg: "",
                touched: false,
              }}
            >
              <FormLabel htmlFor="edit-date" label="Date" required />
              <DatePicker
                id="edit-date"
                name="date"
                value={form.values.date}
                onChange={(val) => form.setFieldValue("date", val)}
                disabled={isUpdating}
                placeholder="Select expense date"
              />
            </FormField>

            <FormField
              error={{
                msg: "",
                touched: false,
              }}
            >
              <FormLabel htmlFor="edit-amount" label="Amount" required />
              <FormInput
                type="text"
                id="edit-amount"
                name="amount"
                value={amountInput.displayValue}
                onChange={amountInput.handleChange}
                onFocus={amountInput.handleFocus}
                onBlur={amountInput.handleBlur}
                placeholder="0.00"
                disabled={isUpdating}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg: "",
                touched: false,
              }}
            >
              <FormLabel
                htmlFor="edit-description"
                label="Description"
                required
              />
              <FormInput
                type="text"
                id="edit-description"
                name="description"
                value={form.values.description}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("description", e.target.value)
                }
                placeholder="Brief description of the expense"
                disabled={isUpdating}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg: "",
                touched: false,
              }}
            >
              <FormLabel htmlFor="edit-vendor" label="Vendor" />
              <FormInput
                type="text"
                id="edit-vendor"
                name="vendor"
                value={form.values.vendor}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("vendor", e.target.value)
                }
                placeholder="Vendor or payee name"
                disabled={isUpdating}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg: "",
                touched: false,
              }}
            >
              <FormLabel htmlFor="edit-notes" label="Notes" />
              <TextArea
                id="edit-notes"
                name="notes"
                rows={3}
                value={form.values.notes}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                  form.setFieldValue("notes", e.target.value)
                }
                placeholder="Additional notes (optional)"
                disabled={isUpdating}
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
          disabled={isUpdating}
        />
        <Button
          label={isUpdating ? "Saving..." : "Save Changes"}
          className="btn btn-primary"
          type="submit"
          formId="edit-expense-form"
          loading={isUpdating}
          disabled={isUpdating}
          icon={
            <i
              className={
                isUpdating ? "bx bx-loader-alt bx-spin" : "bx bx-check"
              }
            />
          }
        />
      </Modal.Footer>
    </Modal>
  );
};
