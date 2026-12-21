import React, { useMemo } from "react";
import { useTranslations } from "next-intl";
import { formatCurrency } from "@utils/currencyMapper";
import { DEFAULT_COLOR_ARRAY, ChartContainer } from "@components/Charts";
import type { FacilitySpendSummary } from "@interfaces/facility.interface";

export interface FacilitySpendingSlice {
  // Share of the total, in whole percent
  value: number;
  amount: number;
  name: string;
}

/** Spending per category as donut slices; categories with nothing spent are left out. */
export function useFacilitySpending(
  spentByCategory: FacilitySpendSummary["spentByCategory"] | undefined
): FacilitySpendingSlice[] {
  const t = useTranslations("facility");
  return useMemo(() => {
    const entries = Object.entries(spentByCategory ?? {}).filter(
      ([, amount]) => (amount ?? 0) > 0
    );
    const total = entries.reduce((sum, [, amount]) => sum + (amount ?? 0), 0);
    return entries.map(([category, amount]) => ({
      name: t(`categories.${category}`),
      value: total > 0 ? Math.round(((amount ?? 0) / total) * 100) : 0,
      amount: amount ?? 0,
    }));
  }, [spentByCategory, t]);
}

interface FacilitySpendingDonutProps {
  data: FacilitySpendingSlice[];
  currency: string;
  height?: number;
}

export function FacilitySpendingDonut({
  height = 260,
  currency,
  data,
}: FacilitySpendingDonutProps) {
  return (
    <ChartContainer
      type="donut"
      data={data}
      height={height}
      colors={DEFAULT_COLOR_ARRAY}
      showLegend={true}
      legend={data.map((item, index) => ({
        name: `${item.name} · ${formatCurrency(item.amount, currency)}`,
        color: DEFAULT_COLOR_ARRAY[index % DEFAULT_COLOR_ARRAY.length],
      }))}
      chartProps={{
        donutchart: {
          showTotal: false,
          showTooltip: true,
          innerRadius: "55%",
          outerRadius: "80%",
          // Slices plot shares; say so and show the money
          tooltipFormatter: (point) =>
            `${point.name} · ${point.value}% (${formatCurrency(point.amount, currency)})`,
        },
      }}
    />
  );
}
