import React from "react";
import { formatCurrency } from "@utils/index";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

const MONTHLY_REVENUE_DATA = [
  { name: "Sep", value: 720000, income: 720000, expenses: 210000 },
  { name: "Oct", value: 810000, income: 810000, expenses: 195000 },
  { name: "Nov", value: 760000, income: 760000, expenses: 230000 },
  { name: "Dec", value: 890000, income: 890000, expenses: 260000 },
  { name: "Jan", value: 920000, income: 920000, expenses: 240000 },
  { name: "Feb", value: 937500, income: 937500, expenses: 297000 },
];

const EXPENSE_BREAKDOWN_DATA = [
  { name: "Maintenance", value: 118000 },
  { name: "Taxes", value: 74250 },
  { name: "Insurance", value: 59400 },
  { name: "Utilities", value: 44550 },
];

const PROPERTY_INCOME_DATA = [
  { name: "Sunset Apts", value: 395000 },
  { name: "Riverside Lofts", value: 310000 },
  { name: "Harbor View", value: 232500 },
];

const SUMMARY_STATS = [
  { label: "Total Income (YTD)", value: 5037500, icon: "bx-trending-up", variant: "success" },
  { label: "Total Expenses (YTD)", value: 1432000, icon: "bx-trending-down", variant: "danger" },
  { label: "Net Profit (YTD)", value: 3605500, icon: "bx-dollar-circle", variant: "revenue" },
  { label: "Profit Margin", value: null, display: "71.6%", icon: "bx-pie-chart-alt-2", variant: "info" },
];

export const FinancialReportsTab: React.FC = () => {
  return (
    <>
      {/* Summary stat cards */}
      <div className="flex-row financial-summary-row">
        {SUMMARY_STATS.map((stat) => (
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
                data={MONTHLY_REVENUE_DATA}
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
              <ChartContainer
                type="donut"
                data={EXPENSE_BREAKDOWN_DATA}
                height={240}
                colors={[DEFAULT_COLOR_ARRAY[0], DEFAULT_COLOR_ARRAY[4], DEFAULT_COLOR_ARRAY[1], DEFAULT_COLOR_ARRAY[2]]}
                showLegend={true}
                legend={EXPENSE_BREAKDOWN_DATA.map((item, i) => ({
                  name: item.name,
                  color: [DEFAULT_COLOR_ARRAY[0], DEFAULT_COLOR_ARRAY[4], DEFAULT_COLOR_ARRAY[1], DEFAULT_COLOR_ARRAY[2]][i],
                  value: formatCurrency(item.value, "USD"),
                }))}
                chartProps={{
                  donutchart: { showTotal: false, showTooltip: true, innerRadius: "55%", outerRadius: "80%" },
                }}
              />
            </PanelContent>
          </Panel>
        </PanelsWrapper>

        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Income by Property" }} />
            <PanelContent>
              <ChartContainer
                type="horizontalBar"
                data={PROPERTY_INCOME_DATA}
                height={240}
                colors={[DEFAULT_COLOR_ARRAY[0], DEFAULT_COLOR_ARRAY[2], DEFAULT_COLOR_ARRAY[1]]}
              />
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>
    </>
  );
};
