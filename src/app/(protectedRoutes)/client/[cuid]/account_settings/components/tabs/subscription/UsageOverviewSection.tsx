import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

interface UsageMetric {
  label: string;
  icon: string;
  subtitle: string;
  used: number;
  limit: number;
}

interface UsageOverviewSectionProps {
  properties: { used: number; limit: number };
  units: { used: number; limit: number };
  seats: {
    used: number;
    limit: number;
    included: number;
    purchased: number;
  };
  onPurchaseSeats?: () => void;
}

function getUsageStatus(used: number, limit: number) {
  const pct = limit > 0 ? (used / limit) * 100 : 0;
  if (pct >= 100) return { badge: "At Limit", variant: "danger" as const };
  if (pct >= 80) return { badge: "Almost Full", variant: "warning" as const };
  return { badge: "OK", variant: "success" as const };
}

function UsageCard({
  metric,
  footerAction,
}: {
  metric: UsageMetric;
  footerAction?: React.ReactNode;
}) {
  const { badge, variant } = getUsageStatus(metric.used, metric.limit);
  const pct =
    metric.limit > 0 ? Math.min(100, (metric.used / metric.limit) * 100) : 0;

  return (
    <div className="settings-card">
      <div className="settings-card__header">
        <div className={`settings-card__icon settings-card__icon--${variant}`}>
          <Icon name={metric.icon} />
        </div>
        <div>
          <h3 className="settings-card__title">{metric.label}</h3>
          <p className="settings-card__subtitle">{metric.subtitle}</p>
        </div>
      </div>
      <div className="settings-card__body">
        <div className="usage-bar">
          <div className="usage-bar__header">
            <span className="usage-bar__label">
              {metric.used} of {metric.limit}
            </span>
            <span className={`status-badge ${variant}`}>{badge}</span>
          </div>
          <div className="usage-bar__track">
            <div
              className={`usage-bar__fill usage-bar__fill--${variant}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
      {footerAction && (
        <div className="settings-card__footer">{footerAction}</div>
      )}
    </div>
  );
}

export function UsageOverviewSection({
  properties,
  units,
  seats,
  onPurchaseSeats,
}: UsageOverviewSectionProps) {
  const metrics: UsageMetric[] = [
    {
      label: "Properties",
      icon: "bx-building-house",
      subtitle: "Active properties",
      ...properties,
    },
    {
      label: "Units",
      icon: "bx-door-open",
      subtitle: "Active units",
      ...units,
    },
    {
      label: "Team Seats",
      icon: "bx-group",
      subtitle: `${seats.included} incl + ${seats.purchased} purchased`,
      used: seats.used,
      limit: seats.limit,
    },
  ];

  return (
    <div className="section">
      <div className="section__header">
        <div>
          <h3 className="section__title">
            <Icon name="bx-bar-chart-alt-2" /> Usage Overview
          </h3>
          <p className="section__subtitle">
            Current usage against your plan limits
          </p>
        </div>
      </div>
      <div className="cards-grid cards-grid--3">
        {metrics.map((metric) => (
          <UsageCard
            key={metric.label}
            metric={metric}
            footerAction={
              metric.label === "Team Seats" && onPurchaseSeats ? (
                <Button
                  className="btn btn-outline btn-sm"
                  label="Manage Seats"
                  icon={<Icon name="bx-user-plus" />}
                  onClick={onPurchaseSeats}
                />
              ) : undefined
            }
          />
        ))}
      </div>
      {false && onPurchaseSeats && seats.used >= seats.limit && (
        <Button
          className="btn btn-ghost btn-sm"
          label="Purchase More Seats"
          icon={<Icon name="bx-plus" />}
          onClick={onPurchaseSeats}
        />
      )}
    </div>
  );
}
