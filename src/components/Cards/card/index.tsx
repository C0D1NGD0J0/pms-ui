import React from "react";
import { Icon } from "@components/Icon";
import { Tooltip } from "@components/FormElements";

export interface CardTrend {
  value: string;
  direction: "up" | "down" | "neutral";
  period?: string;
}

export interface CardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  subText?: string;
  trend?: CardTrend;
  description?: string | React.ReactNode;
  tooltip?: string;
  variant?: "default" | "compact" | "horizontal";
  color?:
    | "default"
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "revenue"
    | "info";
  onClick?: () => void;
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  label,
  value,
  icon,
  subText,
  trend,
  description,
  tooltip,
  variant = "default",
  color = "default",
  onClick,
  className = "",
}) => {
  const classes = [
    "card",
    variant !== "default" ? `card--${variant}` : "",
    color !== "default" ? `card--${color}` : "",
    onClick ? "card--clickable" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const trendIcon =
    trend?.direction === "up"
      ? "bx-up-arrow-alt"
      : trend?.direction === "down"
        ? "bx-down-arrow-alt"
        : "bx-minus";

  return (
    <div className={classes} onClick={onClick}>
      {tooltip && (
        <Tooltip content={tooltip} placement="bottom">
          <span className="card__tooltip-trigger">
            <Icon name="bx-info-circle" />
          </span>
        </Tooltip>
      )}
      {icon && (
        <div
          className={[
            "card__icon-container",
            color !== "default" ? `card__icon-container--${color}` : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {icon}
        </div>
      )}
      <div className="card__content">
        <div className="card__label">{label}</div>
        <div className="card__value">{value}</div>
        {subText && <div className="card__sub-text">{subText}</div>}
        {trend && (
          <div className="card__trend">
            {trend.direction !== "neutral" && (
              <span
                className={`card__trend-value card__trend-value--${trend.direction}`}
              >
                <i className={`bx ${trendIcon}`}></i>
                {trend.value}
              </span>
            )}
            {trend.period && (
              <span className="card__trend-period">{trend.period}</span>
            )}
          </div>
        )}
        {description && <div className="card__description">{description}</div>}
      </div>
    </div>
  );
};
