import React, { useMemo } from "react";
import { formatCurrency } from "@utils/index";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { usePayments } from "../hooks/usePayments";

interface ExpensesTabProps {
  cuid: string;
}

interface ExpenseRecord {
  id: string;
  date: string;
  description: string;
  property: string;
  category: string;
  amount: number;
  paymentMethod: string;
}

const EXPENSE_COLORS = [
  DEFAULT_COLOR_ARRAY[0],
  DEFAULT_COLOR_ARRAY[4],
  DEFAULT_COLOR_ARRAY[1],
  DEFAULT_COLOR_ARRAY[2],
];

const categoryColors: Record<string, string> = {
  maintenance: EXPENSE_COLORS[0],
  rent: EXPENSE_COLORS[1],
  late_fee: EXPENSE_COLORS[2],
  other: EXPENSE_COLORS[3],
};

export const ExpensesTab: React.FC<ExpensesTabProps> = ({ cuid }) => {
  const { payments, isLoading } = usePayments(cuid, { limit: 1000 });

  // Convert payments to expense records (rent is income, not an expense)
  const expenses: ExpenseRecord[] = useMemo(() => {
    return payments
      .filter((payment: any) => payment.paymentType !== 'rent')
      .map((payment: any) => ({
        id: payment.pytuid || payment._id,
        date: payment.paidAt || payment.dueDate,
        description: payment.description || `${payment.paymentType} payment`,
        property: payment.property || "N/A",
        category: payment.paymentType || "other",
        amount: (payment.baseAmount || 0) + (payment.processingFee || 0),
        paymentMethod: payment.paymentMethod || "N/A",
      }));
  }, [payments]);

  // Calculate category breakdown
  const categoryData = useMemo(() => {
    const totals: Record<string, number> = {};
    expenses.forEach((exp) => {
      totals[exp.category] = (totals[exp.category] || 0) + exp.amount;
    });

    const totalExpenses = Object.values(totals).reduce((sum, val) => sum + val, 0);

    return Object.entries(totals).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, ' '),
      value: totalExpenses > 0 ? Math.round((value / totalExpenses) * 100) : 0,
      amount: value,
    }));
  }, [expenses]);

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const legendItems = categoryData.map((item, i) => ({
    name: `${item.name} (${item.value}%)`,
    color: EXPENSE_COLORS[i % EXPENSE_COLORS.length],
  }));

  const columns: TableColumn<ExpenseRecord>[] = [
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
      dataIndex: "property",
      key: "property",
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (category: string) => (
        <span
          className="expense-category-badge"
          style={{
            borderColor: categoryColors[category] ?? "#ccc",
            color: categoryColors[category] ?? "#666"
          }}
        >
          {category.charAt(0).toUpperCase() + category.slice(1).replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      title: "Amount",
      dataIndex: "amount",
      key: "amount",
      render: (amount: number) => (
        <span className="payment-amount">{formatCurrency(amount, "USD")}</span>
      ),
    },
    {
      title: "Payment Method",
      dataIndex: "paymentMethod",
      key: "paymentMethod",
      render: (method: string) => method.charAt(0).toUpperCase() + method.slice(1).replace(/_/g, ' '),
    },
    {
      title: "Action",
      dataIndex: "id",
      key: "action",
      render: () => (
        <div className="table-actions">
          <button className="table-action-btn" title="View expense">
            <i className="bx bx-show" />
          </button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="loading-container">
        <i className="bx bx-loader-alt bx-spin"></i>
        <p>Loading expense data...</p>
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <EmptyState
        icon={{ name: "bx-receipt", variant: "boxicon" }}
        title="No Expenses Found"
        description="There are no expense records available at this time."
      />
    );
  }

  return (
    <>
      {/* Top row: chart + summary side by side */}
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
                {categoryData.map((item, i) => {
                  return (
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
                  );
                })}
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
              rowKey="id"
              withHeader={true}
              headerTitle={`Total Expenses: ${formatCurrency(totalExpenses, "USD")}`}
              tableVariant="alt-2"
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );
};
