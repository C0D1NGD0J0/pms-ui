import React from "react";
import { CardGrid, Card } from "@components/Cards";

export interface MetricData {
  value: string | number;
  label: string;
  tooltip?: string;
  change?: {
    value: string;
    trend: "positive" | "negative" | "neutral";
  };
}

export interface PropertyMetricsProps {
  metrics: MetricData[];
}

export function PropertyMetrics({ metrics }: PropertyMetricsProps) {
  return (
    <CardGrid>
      {metrics.map((metric, index) => (
        <Card
          key={index}
          variant="compact"
          value={metric.value}
          label={metric.label}
          tooltip={metric.tooltip}
          trend={
            metric.change
              ? {
                  value: metric.change.value,
                  direction:
                    metric.change.trend === "positive"
                      ? "up"
                      : metric.change.trend === "negative"
                        ? "down"
                        : "neutral",
                }
              : undefined
          }
        />
      ))}
    </CardGrid>
  );
}
