import React from "react";

interface InsightCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: string;
    direction: "up" | "down" | "none";
    period?: string;
  };
  description?: string | React.ReactNode;
  className?: string;
  variant?: "default" | "revenue" | "success" | "warning" | "danger";
  onClick?: () => void;
}

export const InsightCard: React.FC<InsightCardProps> = ({
  title,
  value,
  icon,
  trend,
  description,
  className = "",
  variant = "default",
  onClick,
}) => {
  const variantClass = variant !== "default" ? `insight-card--${variant}` : "";

  return (
    <div
      className={`insight-card ${variantClass} ${className} ${onClick ? "insight-card--clickable" : ""}`}
      onClick={onClick}
    >
      <div
        className={`insight-card__icon-container ${variant !== "default" ? `insight-card__icon-container--${variant}` : ""}`}
      >
        {icon}
      </div>
      <div className="insight-card__content">
        <div className="insight-card__title">{title}</div>
        <div className="insight-card__value">{value}</div>
        {trend && (
          <div className="insight-card__trend">
            {trend.direction !== "none" && (
              <span className={`trend-${trend.direction}`}>
                <i className={`bx bx-${trend.direction}-arrow-alt`}></i>{" "}
                {trend.value}
              </span>
            )}
            {trend.period && (
              <span className="trend-period">{trend.period}</span>
            )}
          </div>
        )}
        {description && (
          <div className="insight-card__description">
            <span className="trend-period">{description}</span>
          </div>
        )}
      </div>
    </div>
  );
};
