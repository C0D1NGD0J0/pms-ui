import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { expenseService } from "@services/expense";
import { EmptyState } from "@components/EmptyState";
import { usePaymentsList } from "@hooks/usePaymentsList";
import type { ExpenseItem } from "@interfaces/expense.interface";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  calcPaymentAmount,
  calcProfitMargin,
  formatCurrency,
  calcNetProfit,
} from "@utils/index";

interface FinancialReportsTabProps {
  cuid: string;
  canViewPlatformFees?: boolean;
}

const REPORT_COLORS = [
  DEFAULT_COLOR_ARRAY[0],
  DEFAULT_COLOR_ARRAY[4],
  DEFAULT_COLOR_ARRAY[1],
  DEFAULT_COLOR_ARRAY[2],
];

const INCOME_TYPES = new Set([
  "rent",
  "late_fee",
  "maintenance",
  "security_deposit",
]);

export const FinancialReportsTab: React.FC<FinancialReportsTabProps> = ({
  cuid,
  canViewPlatformFees = false,
}) => {
  const t = useTranslations("payments");
  const { ytdFrom, ytdTo } = useMemo(
    () => ({
      ytdFrom: `${new Date().getFullYear()}-01-01`,
      ytdTo: new Date().toISOString().slice(0, 10),
    }),
    []
  );

  const { payments, isLoading: isLoadingPayments } = usePaymentsList(cuid, {
    limit: 1000,
  });

  const { data: expenseData, isLoading: isLoadingExpenses } = useQuery({
    queryKey: ["expenses-report", cuid, ytdFrom, ytdTo],
    queryFn: () =>
      expenseService.listExpenses(cuid, {
        from: ytdFrom,
        to: ytdTo,
        limit: 1000,
      }),
    enabled: !!cuid,
    throwOnError: false,
  });

  const expenses: ExpenseItem[] = expenseData?.data?.items ?? [];
  const isLoading = isLoadingPayments || isLoadingExpenses;

  // Calculate monthly income/expenses for last 6 months
  const monthlyData = useMemo(() => {
    const monthMap: Record<string, { income: number; expenses: number }> = {};
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      monthMap[key] = { income: 0, expenses: 0 };
    }

    payments.forEach((payment: any) => {
      if (payment.status !== "paid") return;
      const paymentDate = new Date(payment.paidAt || payment.dueDate);
      const key = `${paymentDate.getFullYear()}-${String(paymentDate.getMonth() + 1).padStart(2, "0")}`;
      if (!monthMap[key]) return;
      const amount = calcPaymentAmount(
        payment.baseAmount,
        payment.processingFee
      );
      if (INCOME_TYPES.has(payment.paymentType)) {
        monthMap[key].income += amount;
      } else if (payment.paymentType === "deposit_refund") {
        monthMap[key].expenses += amount;
      }
    });

    // Add real operating expenses to monthly buckets
    expenses.forEach((expense) => {
      const expenseDate = new Date(expense.date);
      const key = `${expenseDate.getFullYear()}-${String(expenseDate.getMonth() + 1).padStart(2, "0")}`;
      if (monthMap[key]) monthMap[key].expenses += expense.amount;
    });

    return Object.keys(monthMap)
      .sort()
      .map((key) => {
        const [year, month] = key.split("-");
        const date = new Date(parseInt(year), parseInt(month) - 1, 1);
        return {
          name: date.toLocaleDateString("en-US", { month: "short" }),
          income: monthMap[key].income,
          expenses: monthMap[key].expenses,
          value: monthMap[key].income,
        };
      });
  }, [payments, expenses]);

  // Income breakdown by payment type (all paid inflows)
  const incomeBreakdown = useMemo(() => {
    const breakdown: Record<string, number> = {};
    payments.forEach((payment: any) => {
      if (payment.status === "paid" && INCOME_TYPES.has(payment.paymentType)) {
        const type = payment.paymentType || "other";
        const amount = calcPaymentAmount(
          payment.baseAmount,
          payment.processingFee
        );
        breakdown[type] = (breakdown[type] || 0) + amount;
      }
    });
    return Object.entries(breakdown).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, " "),
      value,
    }));
  }, [payments]);

  // Expense breakdown: deposit_refunds + operating expenses by category
  const expenseBreakdown = useMemo(() => {
    const breakdown: Record<string, number> = {};

    payments.forEach((p: any) => {
      if (p.status === "paid" && p.paymentType === "deposit_refund") {
        const amount = calcPaymentAmount(p.baseAmount, p.processingFee);
        breakdown["Deposit Refund"] =
          (breakdown["Deposit Refund"] || 0) + amount;
      }
    });

    expenses.forEach((e) => {
      const label =
        e.category.charAt(0).toUpperCase() +
        e.category.slice(1).replace(/_/g, " ");
      breakdown[label] = (breakdown[label] || 0) + e.amount;
    });

    return Object.entries(breakdown)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [payments, expenses]);

  // Income by property (all paid inflow types)
  const propertyIncome = useMemo(() => {
    const incomeMap: Record<string, number> = {};
    payments.forEach((payment: any) => {
      if (payment.status === "paid" && INCOME_TYPES.has(payment.paymentType)) {
        // Use the first line of the address (street) to keep chart labels short.
        // Full addresses like "38 Bourdillon Rd, Ikoyi, Lagos 106104, Lagos, Nigeria"
        // overflow the chart axis — just the street name is enough to identify it.
        const raw = payment.property || "Unknown Property";
        const propertyName = raw.split(",")[0].trim();
        const amount = calcPaymentAmount(
          payment.baseAmount,
          payment.processingFee
        );
        incomeMap[propertyName] = (incomeMap[propertyName] || 0) + amount;
      }
    });
    return Object.entries(incomeMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [payments]);

  // Summary stats
  const summaryStats = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;

    payments.forEach((payment: any) => {
      if (payment.status !== "paid") return;
      const amount = calcPaymentAmount(
        payment.baseAmount,
        payment.processingFee
      );
      if (INCOME_TYPES.has(payment.paymentType)) {
        totalIncome += amount;
      } else if (payment.paymentType === "deposit_refund") {
        totalExpenses += amount;
      }
    });

    // Add real operating expenses (amounts stored in cents)
    expenses.forEach((expense) => {
      totalExpenses += expense.amount;
    });

    const netProfit = calcNetProfit(totalIncome, totalExpenses);
    const profitMargin = calcProfitMargin(netProfit, totalIncome);

    return [
      {
        label: t("financialReports.totalIncomeYTD"),
        value: totalIncome,
        icon: "bx-trending-up",
        variant: "success",
      },
      {
        label: t("financialReports.totalExpensesYTD"),
        value: totalExpenses,
        icon: "bx-trending-down",
        variant: "danger",
      },
      {
        label: t("financialReports.netIncomeYTD"),
        value: netProfit,
        icon: "bx-dollar-circle",
        variant: "revenue",
      },
      {
        label: t("financialReports.profitMargin"),
        value: null,
        display: `${profitMargin}%`,
        icon: "bx-pie-chart-alt-2",
        variant: "info",
      },
    ];
  }, [payments, expenses, t]);

  // Platform fee breakdown (super admin / finance only)
  // Fee summary for super admins / finance — shows what was deducted
  // from PM payouts. Internal Stripe costs and platform profit are
  // stripped at the API level (only ROOT_ADMIN sees those).
  const feeStats = useMemo(() => {
    if (!canViewPlatformFees) return null;

    let totalApplicationFees = 0;
    let paidCount = 0;

    payments.forEach((payment: any) => {
      if (payment.status !== "paid") return;
      if (!INCOME_TYPES.has(payment.paymentType)) return;
      paidCount++;
      totalApplicationFees += payment.applicationFee ?? 0;
    });

    const pmNetPayout = payments
      .filter(
        (p: any) => p.status === "paid" && INCOME_TYPES.has(p.paymentType)
      )
      .reduce(
        (sum: number, p: any) =>
          sum + (p.baseAmount ?? 0) - (p.applicationFee ?? 0),
        0
      );

    return { totalApplicationFees, paidCount, pmNetPayout };
  }, [payments, canViewPlatformFees]);

  if (isLoading) {
    return (
      <div className="loading-container">
        <Icon name="bx-loader-alt" spin />
        <p>{t("financialReports.loading")}</p>
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <EmptyState
        icon={{ name: "bx-chart", variant: "boxicon" }}
        title={t("financialReports.noData")}
        description={t("financialReports.noDataDesc")}
      />
    );
  }

  return (
    <div className="payment-detail-page">
      {/* Financial Summary */}
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader
              header={{ title: t("financialReports.title") }}
            />
            <PanelContent>
              <div className="detail-grid">
                {summaryStats.map((stat) => (
                  <div key={stat.label} className="detail-row">
                    <span className="detail-label">{stat.label}</span>
                    <span className="detail-value">
                      {stat.display ?? formatCurrency(stat.value!, "USD")}
                    </span>
                  </div>
                ))}
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      {/* Income vs Expenses line chart */}
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader
              header={{ title: t("financialReports.incomeVsExpenses") }}
            />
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

      {/* Income by type + Expense breakdown */}
      <div className="flex-row financial-charts-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader
              header={{ title: t("financialReports.incomeByType") }}
            />
            <PanelContent>
              {incomeBreakdown.length > 0 ? (
                <ChartContainer
                  type="donut"
                  data={incomeBreakdown}
                  height={240}
                  colors={REPORT_COLORS}
                  showLegend={true}
                  legend={incomeBreakdown.map((item, i) => ({
                    name: item.name,
                    color: REPORT_COLORS[i % REPORT_COLORS.length],
                    value: formatCurrency(item.value, "USD"),
                  }))}
                  chartProps={{
                    donutchart: {
                      showTotal: false,
                      showTooltip: true,
                      innerRadius: "55%",
                      outerRadius: "80%",
                    },
                  }}
                />
              ) : (
                <EmptyState
                  icon={{ name: "bx-receipt", variant: "boxicon" }}
                  title={t("financialReports.noIncomeData")}
                  description={t("financialReports.noIncomeData")}
                />
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>

        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader
              header={{ title: t("financialReports.expenseBreakdown") }}
            />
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
                    donutchart: {
                      showTotal: false,
                      showTooltip: true,
                      innerRadius: "55%",
                      outerRadius: "80%",
                    },
                  }}
                />
              ) : (
                <EmptyState
                  icon={{ name: "bx-wallet", variant: "boxicon" }}
                  title={t("financialReports.noExpenseData")}
                  description={t("financialReports.noExpenseData")}
                />
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      {/* Income by property */}
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader
              header={{ title: t("financialReports.incomeByProperty") }}
            />
            <PanelContent>
              {propertyIncome.length > 0 ? (
                <ChartContainer
                  type="horizontalBar"
                  data={propertyIncome}
                  height={240}
                  colors={[
                    DEFAULT_COLOR_ARRAY[0],
                    DEFAULT_COLOR_ARRAY[2],
                    DEFAULT_COLOR_ARRAY[1],
                  ]}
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

      {/* Fee Summary — super admin / finance staff */}
      {feeStats && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader
                header={{ title: t("financialReports.platformFeeBreakdown") }}
              />
              <PanelContent>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-label">
                      {t("financialReports.paidTransactions")}
                    </span>
                    <span className="detail-value">
                      {feeStats.paidCount}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">
                      {t("financialReports.totalCollected")}
                    </span>
                    <span className="detail-value detail-value--deduction">
                      -
                      {formatCurrency(
                        feeStats.totalApplicationFees,
                        "USD"
                      )}
                    </span>
                  </div>
                  <div className="detail-row detail-row--total">
                    <span className="detail-label">
                      {t("financialReports.pmNetPayout")}
                    </span>
                    <span className="detail-value detail-value--total">
                      {formatCurrency(feeStats.pmNetPayout, "USD")}
                    </span>
                  </div>
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}
    </div>
  );
};
