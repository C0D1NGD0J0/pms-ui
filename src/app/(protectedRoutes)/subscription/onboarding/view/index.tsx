"use client";
import storage from "@utils/storage";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import React, { useEffect, useState } from "react";
import { EmptyState } from "@components/EmptyState";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Modal } from "@components/FormElements";
import { useSearchParams, useRouter } from "next/navigation";
import { ISubscriptionPlan } from "@interfaces/subscription.interface";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@store/sseNotification.store";

const PAYMENT_PROCESSING_KEY = "pms_payment_processing";

interface OnboardingViewProps {
  user: any;
  selectedPlan: ISubscriptionPlan | null;
  plansData?: ISubscriptionPlan[];
  isLoadingPlans: boolean;
  isPlansError: boolean;
  countdown: string;
  hasGracePeriod: boolean;
  isAnnual: boolean;
  isFreeplan: boolean;
  onBillingToggle: () => void;
  handleCheckout: () => void;
  isCheckingOut: boolean;
  onPlanChange: (planName: string) => void;
}

const PREMIUM_FEATURES = [
  "Unlimited properties",
  "Advanced reporting",
  "Priority support",
];

const SUMMARY_ROWS = [{ label: "Tax", value: "Calculated at checkout" }];

export function OnboardingView({
  user,
  selectedPlan,
  plansData,
  isLoadingPlans,
  isPlansError,
  countdown,
  hasGracePeriod,
  isAnnual,
  isFreeplan,
  onBillingToggle,
  handleCheckout,
  isCheckingOut,
  onPlanChange,
}: OnboardingViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { subscriptionInfo } = useSSENotifications();
  const { closePaymentModal } = useSSENotificationActions();

  const { showPaymentModal, paymentStatus, paymentMessage } = subscriptionInfo;
  const returningFromPayment =
    searchParams.get("returning_from_payment") === "true";
  const [pollingTimedOut, setPollingTimedOut] = useState(false);

  useEffect(() => {
    if (showPaymentModal && paymentStatus === "success") {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      queryClient.invalidateQueries({ queryKey: ["clientInfo"] });
    }
  }, [showPaymentModal, paymentStatus, queryClient]);

  // When returning from Stripe, set a sessionStorage flag so the layout guard
  // doesn't immediately redirect us back to onboarding while the webhook processes.
  useEffect(() => {
    if (!returningFromPayment) return;
    if (typeof window !== "undefined") {
      sessionStorage.setItem(PAYMENT_PROCESSING_KEY, "true");
    }
    queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    queryClient.invalidateQueries({ queryKey: ["clientInfo"] });
  }, [returningFromPayment, queryClient]);

  const cuid = user?.client?.cuid ?? "";
  const dashboardHref = cuid ? `/dashboard/${cuid}` : "/dashboard";

  // Redirect when subscription is active — covers direct navigation, refresh, and post-payment.
  // Clear the processing flag so the layout guard resumes normal behaviour.
  const subscriptionIsActive = user?.subscription?.plan?.status === "active";
  useEffect(() => {
    if (subscriptionIsActive) {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(PAYMENT_PROCESSING_KEY);
      }
      const timer = setTimeout(() => {
        router.push(dashboardHref);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [subscriptionIsActive, router, dashboardHref]);

  // Auto-redirect to dashboard when returning from payment with SSE success
  useEffect(() => {
    if (
      returningFromPayment &&
      showPaymentModal &&
      paymentStatus === "success"
    ) {
      const timer = setTimeout(() => {
        router.push(dashboardHref);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [
    returningFromPayment,
    showPaymentModal,
    paymentStatus,
    router,
    dashboardHref,
  ]);

  // One-shot retry: if the webhook hasn't updated subscription status by the time
  // the initial invalidation resolves, check again after 10 seconds. SSE handles
  // subsequent updates; this just covers the window where SSE reconnects after
  // returning from Stripe's page.
  useEffect(() => {
    if (!returningFromPayment || subscriptionIsActive) return;
    const timer = setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    }, 10000);
    return () => clearTimeout(timer);
  }, [returningFromPayment, subscriptionIsActive, queryClient]);

  // After 30 seconds offer an escape hatch — the user can continue to the dashboard
  // while we wait for the webhook to arrive (Stripe retries over hours/days).
  useEffect(() => {
    if (!returningFromPayment || subscriptionIsActive) return;
    const timer = setTimeout(() => setPollingTimedOut(true), 30000);
    return () => clearTimeout(timer);
  }, [returningFromPayment, subscriptionIsActive]);

  const handleSuccessAction = () => {
    closePaymentModal();
    router.push(dashboardHref);
  };

  // Show loading state when subscription is active (redirect in progress) or returning from payment
  if (subscriptionIsActive && returningFromPayment && !showPaymentModal) {
    const timedOutBtn = pollingTimedOut ? (
      <button
        className="btn btn-outline-ghost btn-sm btn-rounded"
        style={{ marginTop: "1rem" }}
        onClick={() => {
          storage.set("onboarding_dismissed", true);
          if (typeof window !== "undefined") {
            sessionStorage.removeItem(PAYMENT_PROCESSING_KEY);
          }
          window.location.href = dashboardHref;
        }}
      >
        Continue to Dashboard
      </button>
    ) : undefined;

    return (
      <Loading
        description={
          pollingTimedOut
            ? "Payment received — subscription access is still being confirmed. You can continue to the dashboard now."
            : "Processing your payment... You'll be redirected shortly."
        }
        customBtn={timedOutBtn}
      />
    );
  }

  if (isLoadingPlans) {
    return <Loading description="Loading subscription details..." />;
  }

  if (isPlansError) {
    return (
      <EmptyState
        type="error"
        title="Error Loading Subscription"
        description="We couldn't load your subscription details. Please try again later."
      />
    );
  }

  // If payment modal is showing, only render the modal (hide the onboarding overlay)
  if (showPaymentModal) {
    return (
      <Modal
        isOpen={showPaymentModal}
        onClose={closePaymentModal}
        title={
          paymentStatus === "success"
            ? "Payment Successful!"
            : paymentStatus === "failed"
              ? "Payment Failed"
              : "Payment Canceled"
        }
      >
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <Icon
            name={
              paymentStatus === "success" ? "bx-check-circle" : "bx-x-circle"
            }
            size="4rem"
            color={
              paymentStatus === "success"
                ? "var(--success-color)"
                : "var(--warning-color)"
            }
            style={{ marginBottom: "1rem" }}
          />
          <h3 style={{ marginBottom: "1rem" }}>
            {paymentStatus === "success"
              ? "Welcome to Your Premium Plan!"
              : paymentStatus === "failed"
                ? "Payment Failed"
                : "Payment Was Not Completed"}
          </h3>
          <p style={{ marginBottom: "2rem" }}>
            {paymentMessage ||
              (paymentStatus === "success"
                ? "Your payment has been processed successfully. You now have full access to all premium features."
                : "Your payment was not completed. You can retry anytime to unlock premium features.")}
          </p>
          <div className="btn-group">
            {paymentStatus === "success" ? (
              <Button
                label="Go to Dashboard"
                className="btn-primary"
                icon={<Icon name="bx-home" />}
                onClick={handleSuccessAction}
              />
            ) : (
              <>
                <Button
                  label="Try Again"
                  className="btn-primary"
                  icon={<Icon name="bx-credit-card" />}
                  onClick={closePaymentModal}
                />
                <Button
                  label="Close"
                  className="btn-outline"
                  onClick={closePaymentModal}
                />
              </>
            )}
          </div>
        </div>
      </Modal>
    );
  }

  const planName = user?.subscription?.plan?.name || "Starter";
  const displayPlanName =
    selectedPlan?.name || planName.charAt(0).toUpperCase() + planName.slice(1);
  const displayPrice = isAnnual
    ? selectedPlan?.pricing.annual.displayPrice || "$79"
    : selectedPlan?.pricing.monthly.displayPrice || "$79";
  const billingPeriod = isAnnual ? "year" : "month";
  const billingCycle = isAnnual ? "Annual" : "Monthly";

  const handleClose = () => {
    storage.set("onboarding_dismissed", true);
    router.push(dashboardHref);
  };

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-container">
        <Button
          onClick={handleClose}
          label=""
          className="onboarding-close-btn"
          aria-label="Close"
          title="I'll pay later"
          icon={<Icon name="bx-x" />}
        />

        <Banner
          type="warning"
          title="Complete Your Payment to Unlock Full Access"
          description={
            hasGracePeriod ? (
              <div className="onboarding-countdown">
                <Icon name="bx-timer" />
                <span>
                  Trial expires in: <strong>{countdown}</strong>
                </span>
              </div>
            ) : undefined
          }
          icon="bx-time-five"
          className="onboarding-banner"
        />

        <div className="onboarding-content">
          <div className="onboarding-content__visual">
            <div className="onboarding-visual-card">
              <div className="onboarding-visual-card__icon">
                <Icon name="bx-rocket" />
              </div>
              <h3 className="onboarding-visual-card__title">
                Unlock Your Full Potential
              </h3>
              <p className="onboarding-visual-card__description">
                Complete your payment to access all premium features and start
                managing your properties like a pro.
              </p>

              <div className="onboarding-features-preview">
                {PREMIUM_FEATURES.map((feature) => (
                  <div
                    key={feature}
                    className="onboarding-features-preview__item"
                  >
                    <Icon name="bx-check-circle" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="onboarding-content__payment">
            <div className="onboarding-payment-box">
              <div className="billing-toggle">
                <span
                  className={`billing-toggle__label ${!isAnnual ? "active" : ""}`}
                >
                  Monthly
                </span>
                <div
                  className={`billing-toggle__switch ${isAnnual ? "annual" : ""}`}
                  onClick={onBillingToggle}
                />
                <span
                  className={`billing-toggle__label ${isAnnual ? "active" : ""}`}
                >
                  Annual
                </span>
                <span className="billing-toggle__badge">Save 20%</span>
              </div>

              <div className="onboarding-plan-selector">
                {plansData && plansData.length > 0 ? (
                  plansData.map((plan) => (
                    <button
                      key={plan.planName}
                      className={`onboarding-plan-selector__option ${
                        selectedPlan?.planName === plan.planName
                          ? "onboarding-plan-selector__option--active"
                          : ""
                      }`}
                      onClick={() => onPlanChange(plan.planName)}
                    >
                      <span className="onboarding-plan-selector__name">
                        {plan.name}
                      </span>
                      <span className="onboarding-plan-selector__price">
                        {isAnnual
                          ? plan.pricing.annual.displayPrice
                          : plan.pricing.monthly.displayPrice}
                      </span>
                    </button>
                  ))
                ) : (
                  <div
                    style={{
                      padding: "1rem",
                      textAlign: "center",
                      color: "#999",
                    }}
                  >
                    Loading plans...
                  </div>
                )}
              </div>

              <div className="onboarding-payment-box__header">
                <span className="onboarding-payment-box__badge">
                  {displayPlanName} Plan
                </span>
                <div className="onboarding-payment-box__price">
                  <span className="onboarding-payment-box__amount">
                    {displayPrice}
                  </span>
                  <span className="onboarding-payment-box__period">
                    /{billingPeriod}
                  </span>
                </div>
              </div>

              <div className="onboarding-payment-box__summary">
                <div className="onboarding-payment-box__row">
                  <span>
                    {displayPlanName} Plan ({billingCycle})
                  </span>
                  <span>{displayPrice}</span>
                </div>
                {SUMMARY_ROWS.map((row) => (
                  <div key={row.label} className="onboarding-payment-box__row">
                    <span>{row.label}</span>
                    <span>{row.value}</span>
                  </div>
                ))}
                <div className="onboarding-payment-box__row onboarding-payment-box__row--total">
                  <span>Total Due Today</span>
                  <span>{displayPrice}</span>
                </div>
              </div>
              <div className="btn-group">
                <Button
                  onClick={handleCheckout}
                  disabled={isCheckingOut}
                  loading={isCheckingOut}
                  label={
                    isFreeplan ? "Activate for Free" : "Continue to Payment"
                  }
                  loadingText="Processing..."
                  className="btn-primary btn-full onboarding-payment-box__cta"
                  icon={
                    <Icon
                      name={isFreeplan ? "bx-check-circle" : "bx-credit-card"}
                    />
                  }
                />
              </div>

              <div className="onboarding-payment-box__footer">
                <Icon name="bx-lock-alt" />
                <span>Secure payment powered by Stripe</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
