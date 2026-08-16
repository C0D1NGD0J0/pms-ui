import React from "react";
import { Icon } from "@components/Icon";

interface PlanHeroSectionProps {
  planName: string;
  planIcon: string;
  description: string;
  price: string;
  billingInterval: string;
  status: string;
  onReactivate: () => void;
  onChangePlan: () => void;
}

export function PlanHeroSection({
  planName,
  planIcon,
  description,
  price,
  billingInterval,
}: PlanHeroSectionProps) {
  return (
    <div className="plan-hero">
      <div className="plan-hero__icon">
        <Icon name={planIcon} />
      </div>
      <div className="plan-hero__info">
        <h2>{planName} Plan</h2>
        <p>{description}</p>
      </div>
      <div className="plan-hero__price">
        <span className="amount">{price}</span>
        <span className="period">
          per {billingInterval === "annual" ? "year" : "month"}
        </span>
      </div>
    </div>
  );
}
