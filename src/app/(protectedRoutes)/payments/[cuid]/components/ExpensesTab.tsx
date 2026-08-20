"use client";

import { Icon } from "@components/Icon";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { formatCurrency } from "@utils/index";
import { Loading } from "@components/Loading";
import React, { useState, useMemo } from "react";
import { Button } from "@components/FormElements";
import type { ExpenseItem } from "@src/interfaces";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { useExpenses } from "../hooks/useExpenses";
import { LogExpenseModal } from "./LogExpenseModal";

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

const formatCategory = (cat: string) =>
  cat.charAt(0).toUpperCase() + cat.slice(1).replace(/_/g, " ");

const getPropertyName = (propertyId: ExpenseItem["propertyId"]): string => {
  if (typeof propertyId === "object" && propertyId !== null) {
    return (propertyId as { name?: string }).name || "N/A";
  }
  return "N/A";
};

export const ExpensesTab: React.FC<ExpensesTabProps> = ({ cuid }) => {
  const t = useTranslations("payments");
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);

  const { expenses, isLoading } = useExpenses(cuid);
  const currency = expenses[0]?.currency?.toUpperCase() || "USD";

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
      title: t("table.date"),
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
      title: t("table.description"),
      dataIndex: "description",
      key: "description",
    },
    {
      title: t("table.property"),
      dataIndex: "propertyId",
      key: "property",
      render: (propertyId: ExpenseItem["propertyId"]) =>
        getPropertyName(propertyId),
    },
    {
      title: t("table.category"),
      dataIndex: "category",
      key: "category",
      render: (category: string) => formatCategory(category),
    },
    {
      title: t("table.amount"),
      dataIndex: "amount",
      key: "amount",
      render: (amount: number) => (
        <span className="payment-amount">
          {formatCurrency(amount, currency)}
        </span>
      ),
    },
    {
      title: t("table.method"),
      dataIndex: "paymentMethod",
      key: "paymentMethod",
      render: (method: string) => formatCategory(method),
    },
    {
      title: "",
      dataIndex: "expuid",
      key: "actions",
      render: (_: string, record: ExpenseItem) => (
        <button
          className="table-action-btn"
          title="View expense"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/payments/${cuid}/expenses/${record.expuid}`);
          }}
        >
          <Icon name="bx-chevron-right" />
        </button>
      ),
    },
  ];

  if (isLoading) {
    return <Loading size="regular" description="Loading expense data..." />;
  }

  return (
    <>
      <LogExpenseModal
        cuid={cuid}
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />

      {expenses.length === 0 ? (
        <EmptyState
          icon={{ name: "bx-receipt", variant: "boxicon" }}
          title={t("expenses.noExpenses")}
          description={t("expenses.noExpensesDesc")}
          action={
            <Button
              label={t("expenses.logExpense")}
              className="btn btn-primary"
              onClick={() => setShowModal(true)}
              icon={<Icon name="bx-plus" />}
            />
          }
        />
      ) : (
        <>
          <div className="panel-header-actions">
            <Button
              label={t("expenses.logExpense")}
              className="btn btn-primary"
              onClick={() => setShowModal(true)}
              icon={<Icon name="bx-plus" />}
            />
          </div>

          {/* Top row: chart + summary */}
          <div className="expenses-top-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: t("expenses.categories") }} />
                <PanelContent>
                  <ChartContainer
                    type="donut"
                    data={categoryData}
                    height={260}
                    colors={EXPENSE_COLORS}
                    title={t("expenses.byCategory")}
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
                <PanelHeader header={{ title: t("expenses.summary") }} />
                <PanelContent>
                  <div className="expense-summary-list">
                    {categoryData.map((item, i) => (
                      <div
                        key={item.name}
                        className="expense-summary-row"
                        style={{
                          borderLeftColor:
                            EXPENSE_COLORS[i % EXPENSE_COLORS.length],
                        }}
                      >
                        <div className="expense-summary-row__top">
                          <div className="expense-summary-row__label">
                            <span
                              className="expense-summary-row__dot"
                              style={{
                                backgroundColor:
                                  EXPENSE_COLORS[i % EXPENSE_COLORS.length],
                              }}
                            />
                            {item.name}
                          </div>
                          <div className="expense-summary-row__right">
                            <span className="expense-summary-row__amount">
                              {formatCurrency(item.amount, currency)}
                            </span>
                            <span
                              className="expense-summary-row__pct"
                              style={{
                                backgroundColor:
                                  EXPENSE_COLORS[i % EXPENSE_COLORS.length],
                              }}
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
                              backgroundColor:
                                EXPENSE_COLORS[i % EXPENSE_COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    <div className="expense-summary-total">
                      <span>Total</span>
                      <span>{formatCurrency(totalExpenses, currency)}</span>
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
                  headerTitle={`${t("expenses.totalExpenses")}: ${formatCurrency(totalExpenses, currency)}`}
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
