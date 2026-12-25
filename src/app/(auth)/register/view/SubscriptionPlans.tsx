"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { IServerSubscriptionPlan } from "@interfaces/subscription.interface";
import { type SubscriptionPlan, type BillingInterval } from "@utils/constants";

interface PlanSelectionProps {
  onSelectPlan: (
    plan: SubscriptionPlan,
    pricingId: string | null,
    lookUpKey: string | null,
    billingInterval: BillingInterval
  ) => void;
  plansData?: IServerSubscriptionPlan[];
  isLoadingPlans?: boolean;
  isPlansError?: boolean;
  accountType?: "business" | "individual" | null;
  initialInterval?: BillingInterval;
}

const PLAN_ICONS: Record<string, string> = {
  essential: "bx-user",
  growth: "bx-trending-up",
  portfolio: "bx-buildings",
  enterprise: "bx-crown",
};

export default function SubscriptionPlans({
  onSelectPlan,
  plansData,
  isLoadingPlans,
  isPlansError,
  accountType,
  initialInterval,
}: PlanSelectionProps) {
  const [isAnnual, setIsAnnual] = useState(initialInterval === "annual");

  if (isLoadingPlans) {
    return (
      <Loading description="Loading subscription plans..." textColor="light" />
    );
  }

  if (isPlansError || !plansData?.length) {
    return (
      <EmptyState
        type="error"
        title="Unable to Load Plans"
        description="We couldn't load the subscription plans. Please refresh the page or try again later."
      />
    );
  }

  const filterPlan = (plan: IServerSubscriptionPlan) => {
    if (accountType === "individual") {
      // Individual: Essential + Growth only
      return plan.planName === "essential" || plan.planName === "growth";
    }
    if (accountType === "business") {
      // Business: Portfolio + Enterprise only
      return plan.planName === "portfolio" || plan.planName === "enterprise";
    }
    return true;
  };

  const sortedPlans = [...plansData]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .filter(filterPlan);

  const renderPlanCard = (plan: IServerSubscriptionPlan) => {
    const icon = PLAN_ICONS[plan.planName] || "bx-briefcase";
    const displayPrice = isAnnual
      ? plan.pricing.annual.displayPrice
      : plan.pricing.monthly.displayPrice;

    return (
      <div
        key={plan.planName}
        className={`pricing-card ${plan.isFeatured ? "featured" : ""}`}
        data-plan={plan.planName}
      >
        {plan.featuredBadge && (
          <span className="pricing-card__badge">{plan.featuredBadge}</span>
        )}
        <div className="pricing-card__icon">
          <i className={`bx ${icon}`}></i>
        </div>
        <h2 className="pricing-card__name">{plan.name}</h2>
        <p className="pricing-card__description">{plan.description}</p>
        <div className="pricing-card__price">
          <span className="pricing-card__amount">
            <span className="price-value">{displayPrice}</span>
          </span>
          <span className="pricing-card__period">
            / {isAnnual ? "year" : "month"}
          </span>
        </div>
        <ul className="pricing-card__features">
          {plan.featureList.map((feature, idx) => (
            <li key={idx}>
              <Icon name="bx-check" /> {feature}
            </li>
          ))}
          {plan.disabledFeatures?.map((feature, idx) => (
            <li key={`disabled-${idx}`} className="disabled">
              <Icon name="bx-x" /> {feature}
            </li>
          ))}
        </ul>
        <Button
          variant="plain"
          onClick={() => {
            const selectedPricing = isAnnual
              ? plan.pricing.annual
              : plan.pricing.monthly;
            const billingInterval: BillingInterval = isAnnual
              ? "annual"
              : "monthly";
            onSelectPlan(
              plan.planName as SubscriptionPlan,
              selectedPricing.priceId,
              selectedPricing.lookUpKey,
              billingInterval
            );
          }}
          className={`pricing-card__cta ${plan.isFeatured ? "primary" : "secondary"}`}
        >
          {plan.ctaText}
        </Button>
      </div>
    );
  };

  return (
    <div className="plan-selection">
      <div className="plan-selection__login">
        <span>Already have an account?</span>
        <Link href="/login" className="btn btn-outline btn-sm">
          Sign in
        </Link>
      </div>

      <div className="plan-selection__hero">
        <h1 className="plan-selection__title">Choose Your Perfect Plan</h1>
        <p className="plan-selection__subtitle">
          Whether you&apos;re managing a single property or an entire portfolio,
          we have the right solution for you. Start free and upgrade anytime.
        </p>

        <div className="billing-toggle">
          <span
            className={`billing-toggle__label ${!isAnnual ? "active" : ""}`}
          >
            Monthly
          </span>
          <div
            className={`billing-toggle__switch ${isAnnual ? "annual" : ""}`}
            onClick={() => setIsAnnual(!isAnnual)}
          ></div>
          <span className={`billing-toggle__label ${isAnnual ? "active" : ""}`}>
            Annual
          </span>
          <span className="billing-toggle__badge">Save 20%</span>
        </div>
      </div>

      <div className="pricing-cards">
        {sortedPlans.map((plan) => renderPlanCard(plan))}
      </div>

      <div className="enterprise-cta">
        <div className="enterprise-cta__content">
          {accountType === "individual" ? (
            <>
              <h2 className="enterprise-cta__title">
                <Icon name="bx-buildings" /> Need More Than Growth?
              </h2>
              <p className="enterprise-cta__description">
                Managing multiple properties or a growing team? Switch to a
                business account to access Portfolio and Enterprise plans with
                unlimited properties, advanced analytics, and priority support.
              </p>
            </>
          ) : (
            <>
              <h2 className="enterprise-cta__title">
                <Icon name="bx-help-circle" /> Not Sure Which Plan Fits?
              </h2>
              <p className="enterprise-cta__description">
                Both plans include full property management tools. Enterprise
                adds unlimited properties, custom branding, custom lease
                templates, and a dedicated account manager.
              </p>
              <a
                href="mailto:support@propertydesk.com"
                className="enterprise-cta__link"
              >
                <Icon name="bx-envelope" /> Talk to our sales team
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
