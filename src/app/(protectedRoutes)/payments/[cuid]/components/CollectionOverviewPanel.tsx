import React from "react";
import { formatCurrency } from "@utils/index";

interface ProgressStat {
  label: string;
  value: number;
  percentage: number;
  variant: "success" | "warning" | "danger" | "info";
  tenantCount?: number;
}

interface CollectionOverviewPanelProps {
  stats: ProgressStat[];
  currency?: string;
}

export const CollectionOverviewPanel: React.FC<
  CollectionOverviewPanelProps
> = ({ stats, currency = "USD" }) => {
  const getVariantColor = (variant: string) => {
    switch (variant) {
      case "success":
        return "hsl(145, 65%, 45%)";
      case "warning":
        return "hsl(36, 95%, 50%)";
      case "danger":
        return "hsl(0, 72%, 55%)";
      default:
        return "hsl(220, 70%, 50%)";
    }
  };

  return (
    <div className="collection-overview-modern">
      {stats.map((stat, index) => (
        <div key={index} className="collection-stat-modern">
          <div className="collection-stat-modern__header">
            <div className="collection-stat-modern__label-group">
              <span
                className="collection-stat-modern__dot"
                style={{ backgroundColor: getVariantColor(stat.variant) }}
              />
              <span className="collection-stat-modern__label">
                {stat.label}
              </span>
            </div>
            <div className="collection-stat-modern__value-group">
              <span className="collection-stat-modern__amount">
                {formatCurrency(stat.value, currency)}
              </span>
              {stat.tenantCount !== undefined && (
                <span className="collection-stat-modern__count">
                  ({stat.tenantCount}{" "}
                  {stat.tenantCount === 1 ? "tenant" : "tenants"})
                </span>
              )}
            </div>
          </div>
          <div className="collection-stat-modern__progress">
            <div
              className="collection-stat-modern__bar"
              style={{
                width: `${stat.percentage}%`,
                backgroundColor: getVariantColor(stat.variant),
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
