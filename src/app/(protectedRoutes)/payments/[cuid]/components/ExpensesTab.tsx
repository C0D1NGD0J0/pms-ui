"use client";

import { formatCurrency } from "@utils/index";
import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ExpenseItem } from "@src/interfaces";
import { EmptyState } from "@components/EmptyState";
import { propertyService } from "@services/property";
import { TableColumn, Table } from "@components/Table";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  FormField,
  FormLabel,
  FormInput,
  TextArea,
  Button,
  Select,
  Modal,
} from "@components/FormElements";

import { useCreateExpense, useExpenses } from "../hooks/useExpenses";

interface ExpensesTabProps {
  cuid: string;
}

const EXPENSE_COLORS = [
  DEFAULT_COLOR_ARRAY[0],
  DEFAULT_COLOR_ARRAY[4],
  DEFAULT_COLOR_ARRAY[1],
  DEFAULT_COLOR_ARRAY[2],
  DEFAULT_COLOR_ARRAY[3],
];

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

const formatCategory = (cat: string) =>
  cat.charAt(0).toUpperCase() + cat.slice(1).replace(/_/g, " ");

const getPropertyName = (propertyId: ExpenseItem["propertyId"]): string => {
  if (typeof propertyId === "object" && propertyId !== null) {
    return (propertyId as any).name || "N/A";
  }
  return "N/A";
};

interface CreateExpenseFormState {
  propertyId: string;
  category: string;
  date: string;
  amount: string;
  description: string;
  vendor: string;
  paymentMethod: string;
  notes: string;
}

const defaultForm: CreateExpenseFormState = {
  propertyId: "",
  category: "",
  date: new Date().toISOString().split("T")[0],
  amount: "",
  description: "",
  vendor: "",
  paymentMethod: "",
  notes: "",
};

export const ExpensesTab: React.FC<ExpensesTabProps> = ({ cuid }) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState<CreateExpenseFormState>(defaultForm);
  const [formError, setFormError] = useState<string | null>(null);

  const { expenses, isLoading, refetch } = useExpenses(cuid);
  const createExpense = useCreateExpense(cuid);

  const { data: propertiesData } = useQuery({
    queryKey: ["expense-properties", cuid],
    queryFn: () => propertyService.getClientProperties(cuid),
    enabled: !!cuid,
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

  const categoryData = useMemo(() => {
    const totals: Record<string, number> = {};
    expenses.forEach((exp) => {
      totals[exp.category] = (totals[exp.category] || 0) + exp.amount / 100;
    });
    const total = Object.values(totals).reduce((s, v) => s + v, 0);
    return Object.entries(totals).map(([name, value]) => ({
      name: formatCategory(name),
      value: total > 0 ? Math.round((value / total) * 100) : 0,
      amount: value,
    }));
  }, [expenses]);

  const totalExpenses = useMemo(
    () => expenses.reduce((s, e) => s + e.amount / 100, 0),
    [expenses]
  );

  const legendItems = categoryData.map((item, i) => ({
    name: `${item.name} (${item.value}%)`,
    color: EXPENSE_COLORS[i % EXPENSE_COLORS.length],
  }));

  const columns: TableColumn<ExpenseItem>[] = [
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (date: string) =>
        new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
    },
    {
      title: "Description",
      dataIndex: "description",
      key: "description",
    },
    {
      title: "Property",
      dataIndex: "propertyId",
      key: "property",
      render: (propertyId: ExpenseItem["propertyId"]) => getPropertyName(propertyId),
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (category: string) => formatCategory(category),
    },
    {
      title: "Amount",
      dataIndex: "amount",
      key: "amount",
      render: (amount: number) => (
        <span className="payment-amount">{formatCurrency(amount / 100, "USD")}</span>
      ),
    },
    {
      title: "Method",
      dataIndex: "paymentMethod",
      key: "paymentMethod",
      render: (method: string) => formatCategory(method),
    },
  ];

  const handleFieldChange = (field: keyof CreateExpenseFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.propertyId || !form.category || !form.date || !form.amount || !form.description || !form.paymentMethod) {
      setFormError("Please fill in all required fields.");
      return;
    }

    const amountCents = Math.round(parseFloat(form.amount) * 100);
    if (isNaN(amountCents) || amountCents < 1) {
      setFormError("Amount must be a positive number.");
      return;
    }

    try {
      await createExpense.mutateAsync({
        propertyId: form.propertyId,
        category: form.category,
        date: form.date,
        amount: amountCents,
        description: form.description,
        vendor: form.vendor || undefined,
        paymentMethod: form.paymentMethod,
        notes: form.notes || undefined,
      });
      setForm(defaultForm);
      setShowCreateModal(false);
      refetch();
    } catch (err: any) {
      setFormError(
        err?.response?.data?.message || err?.message || "Failed to create expense."
      );
    }
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
    setForm(defaultForm);
    setFormError(null);
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <i className="bx bx-loader-alt bx-spin"></i>
        <p>Loading expense data...</p>
      </div>
    );
  }

  return (
    <>
      {/* Create Expense Modal */}
      <Modal isOpen={showCreateModal} onClose={handleCloseModal} size="medium" destroyOnHidden>
        <Modal.Header title="Log Expense" onClose={handleCloseModal} />
        <Modal.Content>
          <form id="create-expense-form" onSubmit={handleSubmit}>
            <FormField>
              <FormLabel htmlFor="expense-propertyId" label="Property" required />
              <Select
                id="expense-propertyId"
                name="propertyId"
                value={form.propertyId}
                placeholder="Select property"
                options={propertyOptions}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  handleFieldChange("propertyId", e.target.value)
                }
              />
            </FormField>

            <FormField>
              <FormLabel htmlFor="expense-category" label="Category" required />
              <Select
                id="expense-category"
                name="category"
                value={form.category}
                placeholder="Select category"
                options={CATEGORY_OPTIONS}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  handleFieldChange("category", e.target.value)
                }
              />
            </FormField>

            <FormField>
              <FormLabel htmlFor="expense-date" label="Date" required />
              <FormInput
                id="expense-date"
                name="date"
                type="date"
                value={form.date}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  handleFieldChange("date", e.target.value)
                }
              />
            </FormField>

            <FormField>
              <FormLabel htmlFor="expense-amount" label="Amount (USD)" required />
              <FormInput
                id="expense-amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 150.00"
                value={form.amount}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  handleFieldChange("amount", e.target.value)
                }
              />
            </FormField>

            <FormField>
              <FormLabel htmlFor="expense-description" label="Description" required />
              <FormInput
                id="expense-description"
                name="description"
                type="text"
                placeholder="Brief description of the expense"
                value={form.description}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  handleFieldChange("description", e.target.value)
                }
              />
            </FormField>

            <FormField>
              <FormLabel htmlFor="expense-vendor" label="Vendor" />
              <FormInput
                id="expense-vendor"
                name="vendor"
                type="text"
                placeholder="Vendor or payee name"
                value={form.vendor}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  handleFieldChange("vendor", e.target.value)
                }
              />
            </FormField>

            <FormField>
              <FormLabel htmlFor="expense-paymentMethod" label="Payment Method" required />
              <Select
                id="expense-paymentMethod"
                name="paymentMethod"
                value={form.paymentMethod}
                placeholder="Select method"
                options={PAYMENT_METHOD_OPTIONS}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  handleFieldChange("paymentMethod", e.target.value)
                }
              />
            </FormField>

            <FormField>
              <FormLabel htmlFor="expense-notes" label="Notes" />
              <TextArea
                id="expense-notes"
                name="notes"
                placeholder="Additional notes (optional)"
                value={form.notes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  handleFieldChange("notes", e.target.value)
                }
              />
            </FormField>

            {formError && (
              <p className="form-error-text" style={{ color: "var(--color-error, #e53e3e)", marginTop: 8 }}>
                {formError}
              </p>
            )}
          </form>
        </Modal.Content>
        <Modal.Footer>
          <Button
            label="Cancel"
            className="btn btn-default"
            onClick={handleCloseModal}
            type="button"
          />
          <Button
            label={createExpense.isPending ? "Saving..." : "Log Expense"}
            className="btn btn-primary"
            type="submit"
            formId="create-expense-form"
            disabled={createExpense.isPending}
          />
        </Modal.Footer>
      </Modal>

      {expenses.length === 0 ? (
        <EmptyState
          icon={{ name: "bx-receipt", variant: "boxicon" }}
          title="No Expenses Found"
          description="Start tracking property expenses to see your P&L."
          action={
            <Button
              label="Log Expense"
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            />
          }
        />
      ) : (
        <>
          {/* Top row: chart + summary */}
          <div className="expenses-top-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: "Expense Categories" }} />
                <PanelContent>
                  <ChartContainer
                    type="donut"
                    data={categoryData}
                    height={260}
                    colors={EXPENSE_COLORS}
                    title="By Category"
                    showLegend={true}
                    legend={legendItems}
                    chartProps={{
                      donutchart: {
                        showTotal: true,
                        showTooltip: true,
                        innerRadius: "55%",
                        outerRadius: "80%",
                      },
                    }}
                  />
                </PanelContent>
              </Panel>
            </PanelsWrapper>

            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: "Expense Summary" }} />
                <PanelContent>
                  <div className="expense-summary-list">
                    {categoryData.map((item, i) => (
                      <div
                        key={item.name}
                        className="expense-summary-row"
                        style={{ borderLeftColor: EXPENSE_COLORS[i % EXPENSE_COLORS.length] }}
                      >
                        <div className="expense-summary-row__top">
                          <div className="expense-summary-row__label">
                            <span
                              className="expense-summary-row__dot"
                              style={{ backgroundColor: EXPENSE_COLORS[i % EXPENSE_COLORS.length] }}
                            />
                            {item.name}
                          </div>
                          <div className="expense-summary-row__right">
                            <span className="expense-summary-row__amount">
                              {formatCurrency(item.amount, "USD")}
                            </span>
                            <span
                              className="expense-summary-row__pct"
                              style={{ backgroundColor: EXPENSE_COLORS[i % EXPENSE_COLORS.length] }}
                            >
                              {item.value}%
                            </span>
                          </div>
                        </div>
                        <div className="expense-summary-row__bar-track">
                          <div
                            className="expense-summary-row__bar-fill"
                            style={{
                              width: `${item.value}%`,
                              backgroundColor: EXPENSE_COLORS[i % EXPENSE_COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    <div className="expense-summary-total">
                      <span>Total</span>
                      <span>{formatCurrency(totalExpenses, "USD")}</span>
                    </div>
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>

          {/* Expense table */}
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <Table
                  columns={columns}
                  dataSource={expenses}
                  rowKey="expuid"
                  withHeader={true}
                  headerTitle={`Total Expenses: ${formatCurrency(totalExpenses, "USD")}`}
                  tableVariant="alt-2"
                />
              </Panel>
            </PanelsWrapper>
          </div>
        </>
      )}
    </>
  );
};
