import React from "react";
import { formatCurrency } from "@utils/index";
import { TableColumn, Table } from "@components/Table";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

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

const EXPENSE_CATEGORY_DATA = [
  { name: "Maintenance", value: 40 },
  { name: "Taxes", value: 25 },
  { name: "Insurance", value: 20 },
  { name: "Utilities", value: 15 },
];

const STATIC_EXPENSES: ExpenseRecord[] = [
  {
    id: "EXP001",
    date: "2025-02-28",
    description: "Plumbing Repair",
    property: "45 Central Park",
    category: "Maintenance",
    amount: 35000,
    paymentMethod: "Credit Card",
  },
  {
    id: "EXP002",
    date: "2025-02-22",
    description: "Property Tax Payment",
    property: "8 Madison Ave",
    category: "Taxes",
    amount: 125000,
    paymentMethod: "Bank Transfer",
  },
  {
    id: "EXP003",
    date: "2025-02-18",
    description: "Building Insurance Premium",
    property: "Sunset Apartments",
    category: "Insurance",
    amount: 87500,
    paymentMethod: "Bank Transfer",
  },
  {
    id: "EXP004",
    date: "2025-02-15",
    description: "Electricity & Water",
    property: "Riverside Lofts",
    category: "Utilities",
    amount: 24200,
    paymentMethod: "Direct Debit",
  },
  {
    id: "EXP005",
    date: "2025-02-10",
    description: "HVAC Servicing",
    property: "Harbor View Condos",
    category: "Maintenance",
    amount: 15800,
    paymentMethod: "Credit Card",
  },
  {
    id: "EXP006",
    date: "2025-02-05",
    description: "Landscaping & Grounds",
    property: "45 Central Park",
    category: "Maintenance",
    amount: 9500,
    paymentMethod: "Cash",
  },
];

const categoryColors: Record<string, string> = {
  Maintenance: EXPENSE_COLORS[0],
  Taxes: EXPENSE_COLORS[1],
  Insurance: EXPENSE_COLORS[2],
  Utilities: EXPENSE_COLORS[3],
};

const TOTAL_EXPENSES = STATIC_EXPENSES.reduce((sum, e) => sum + e.amount, 0);

const legendItems = EXPENSE_CATEGORY_DATA.map((item, i) => ({
  name: `${item.name} (${item.value}%)`,
  color: EXPENSE_COLORS[i],
}));

export const ExpensesTab: React.FC = () => {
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
          style={{ borderColor: categoryColors[category] ?? "#ccc", color: categoryColors[category] ?? "#666" }}
        >
          {category}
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
          <button className="table-action-btn" title="Edit expense">
            <i className="bx bx-edit" />
          </button>
        </div>
      ),
    },
  ];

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
                data={EXPENSE_CATEGORY_DATA}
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
                {EXPENSE_CATEGORY_DATA.map((item, i) => {
                  const categoryTotal = STATIC_EXPENSES
                    .filter((e) => e.category === item.name)
                    .reduce((sum, e) => sum + e.amount, 0);
                  return (
                    <div
                      key={item.name}
                      className="expense-summary-row"
                      style={{ borderLeftColor: EXPENSE_COLORS[i] }}
                    >
                      <div className="expense-summary-row__top">
                        <div className="expense-summary-row__label">
                          <span
                            className="expense-summary-row__dot"
                            style={{ backgroundColor: EXPENSE_COLORS[i] }}
                          />
                          {item.name}
                        </div>
                        <div className="expense-summary-row__right">
                          <span className="expense-summary-row__amount">
                            {formatCurrency(categoryTotal, "USD")}
                          </span>
                          <span
                            className="expense-summary-row__pct"
                            style={{ backgroundColor: EXPENSE_COLORS[i] }}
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
                            backgroundColor: EXPENSE_COLORS[i],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="expense-summary-total">
                  <span>Total</span>
                  <span>{formatCurrency(TOTAL_EXPENSES, "USD")}</span>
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
              dataSource={STATIC_EXPENSES}
              rowKey="id"
              withHeader={true}
              headerTitle={`Total Expenses: ${formatCurrency(TOTAL_EXPENSES, "USD")}`}
              tableVariant="alt-2"
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );
};
