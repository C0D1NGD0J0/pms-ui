import React, { useMemo } from "react";
import { formatCurrency } from "@utils/index";
import { EmptyState } from "@components/EmptyState";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { usePayments } from "../hooks/usePayments";

interface FinancialReportsTabProps {
  cuid: string;
}

const REPORT_COLORS = [
  DEFAULT_COLOR_ARRAY[0],
  DEFAULT_COLOR_ARRAY[4],
  DEFAULT_COLOR_ARRAY[1],
  DEFAULT_COLOR_ARRAY[2],
];

export const FinancialReportsTab: React.FC<FinancialReportsTabProps> = ({ cuid }) => {
  const { payments, isLoading } = usePayments(cuid);

  // Calculate monthly income/expenses for last 6 months
  const monthlyData = useMemo(() => {
    const monthMap: Record<string, { income: number; expenses: number }> = {};
    const now = new Date();

    // Initialize last 6 months
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('en-US', { month: 'short' });
      monthMap[key] = { income: 0, expenses: 0 };
    }

    // Aggregate payment data
    payments.forEach((payment: any) => {
      const paymentDate = new Date(payment.paidAt || payment.dueDate);
      const key = `${paymentDate.getFullYear()}-${String(paymentDate.getMonth() + 1).padStart(2, '0')}`;

      if (monthMap[key]) {
        const amount = (payment.baseAmount || 0) + (payment.processingFee || 0);

        if (payment.status === 'paid') {
          if (payment.paymentType === 'rent') {
            monthMap[key].income += amount;
          } else {
            monthMap[key].expenses += amount;
          }
        }
      }
    });

    return Object.keys(monthMap)
      .sort()
      .map(key => {
        const [year, month] = key.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1, 1);
        const monthName = date.toLocaleDateString('en-US', { month: 'short' });

        return {
          name: monthName,
          income: monthMap[key].income,
          expenses: monthMap[key].expenses,
          value: monthMap[key].income,
        };
      });
  }, [payments]);

  // Calculate expense breakdown by payment type
  const expenseBreakdown = useMemo(() => {
    const breakdown: Record<string, number> = {};

    payments.forEach((payment: any) => {
      if (payment.status === 'paid' && payment.paymentType !== 'rent') {
        const type = payment.paymentType || 'other';
        const amount = (payment.baseAmount || 0) + (payment.processingFee || 0);
        breakdown[type] = (breakdown[type] || 0) + amount;
      }
    });

    return Object.entries(breakdown).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, ' '),
      value,
    }));
  }, [payments]);

  // Calculate income by property
  const propertyIncome = useMemo(() => {
    const incomeMap: Record<string, number> = {};

    payments.forEach((payment: any) => {
      if (payment.status === 'paid' && payment.paymentType === 'rent') {
        const propertyName = payment.lease?.property?.name || payment.property?.name || 'Unknown Property';
        const amount = (payment.baseAmount || 0) + (payment.processingFee || 0);
        incomeMap[propertyName] = (incomeMap[propertyName] || 0) + amount;
      }
    });

    return Object.entries(incomeMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5); // Top 5 properties
  }, [payments]);

  // Calculate summary stats
  const summaryStats = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;

    payments.forEach((payment: any) => {
      if (payment.status === 'paid') {
        const amount = (payment.baseAmount || 0) + (payment.processingFee || 0);

        if (payment.paymentType === 'rent') {
          totalIncome += amount;
        } else {
          totalExpenses += amount;
        }
      }
    });

    const netProfit = totalIncome - totalExpenses;
    const profitMargin = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : '0.0';

    return [
      { label: "Total Income (YTD)", value: totalIncome, icon: "bx-trending-up", variant: "success" },
      { label: "Total Expenses (YTD)", value: totalExpenses, icon: "bx-trending-down", variant: "danger" },
      { label: "Net Profit (YTD)", value: netProfit, icon: "bx-dollar-circle", variant: "revenue" },
      { label: "Profit Margin", value: null, display: `${profitMargin}%`, icon: "bx-pie-chart-alt-2", variant: "info" },
    ];
  }, [payments]);

  if (isLoading) {
    return (
      <div className="loading-container">
        <i className="bx bx-loader-alt bx-spin"></i>
        <p>Loading financial reports...</p>
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <EmptyState
        icon={{ name: "bx-chart", variant: "boxicon" }}
        title="No Financial Data Available"
        description="There are no payment records to generate reports from."
      />
    );
  }
  return (
    <>
      {/* Summary stat cards */}
      <div className="flex-row financial-summary-row">
        {summaryStats.map((stat) => (
          <div key={stat.label} className={`financial-summary-card financial-summary-card--${stat.variant}`}>
            <div className="financial-summary-card__icon">
              <i className={`bx ${stat.icon}`} />
            </div>
            <div className="financial-summary-card__body">
              <span className="financial-summary-card__label">{stat.label}</span>
              <span className="financial-summary-card__value">
                {stat.display ?? formatCurrency(stat.value!, "USD")}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Income vs Expenses line chart */}
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Income vs Expenses (Last 6 Months)" }} />
            <PanelContent>
              <ChartContainer
                type="line"
                data={monthlyData}
                height={280}
                colors={[DEFAULT_COLOR_ARRAY[0], DEFAULT_COLOR_ARRAY[4]]}
                chartProps={{
                  lineChart: {
                    dataKeys: ["income", "expenses"],
                    xAxisKey: "name",
                    showDots: true,
                    smooth: true,
                  },
                }}
              />
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      {/* Expense breakdown + per-property income */}
      <div className="flex-row financial-charts-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Expense Breakdown" }} />
            <PanelContent>
              {expenseBreakdown.length > 0 ? (
                <ChartContainer
                  type="donut"
                  data={expenseBreakdown}
                  height={240}
                  colors={REPORT_COLORS}
                  showLegend={true}
                  legend={expenseBreakdown.map((item, i) => ({
                    name: item.name,
                    color: REPORT_COLORS[i % REPORT_COLORS.length],
                    value: formatCurrency(item.value, "USD"),
                  }))}
                  chartProps={{
                    donutchart: { showTotal: false, showTooltip: true, innerRadius: "55%", outerRadius: "80%" },
                  }}
                />
              ) : (
                <EmptyState
                  icon={{ name: "bx-receipt", variant: "boxicon" }}
                  title="No Expense Data"
                  description="No expense data available"
                />
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>

        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Income by Property" }} />
            <PanelContent>
              {propertyIncome.length > 0 ? (
                <ChartContainer
                  type="horizontalBar"
                  data={propertyIncome}
                  height={240}
                  colors={[DEFAULT_COLOR_ARRAY[0], DEFAULT_COLOR_ARRAY[2], DEFAULT_COLOR_ARRAY[1]]}
                />
              ) : (
                <EmptyState
                  icon={{ name: "bx-building", variant: "boxicon" }}
                  title="No Property Income"
                  description="No property income data available"
                />
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );
};
