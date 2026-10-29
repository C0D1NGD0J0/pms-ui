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

const PAYMENT_PROCESSING_KEY = "payment_processing";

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

const SUMMARY_ROWS = [{ label: "Tax", value: "Calculated at checkout" }];

export function OnboardingView({
  user,
  selectedPlan,
  isLoadingPlans,
  isPlansError,
  countdown,
  hasGracePeriod,
  isAnnual,
  isFreeplan,
  onBillingToggle,
  handleCheckout,
  isCheckingOut,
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
    storage.set(PAYMENT_PROCESSING_KEY, true);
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
      storage.remove(PAYMENT_PROCESSING_KEY);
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
          storage.remove(PAYMENT_PROCESSING_KEY);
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
        <div className="payment-result">
          <Icon
            name={
              paymentStatus === "success" ? "bx-check-circle" : "bx-x-circle"
            }
            size="4rem"
            className={`payment-result__icon ${
              paymentStatus === "success" ? "text-success" : "text-warning"
            }`}
          />
          <h3 className="payment-result__title">
            {paymentStatus === "success"
              ? "Welcome to Your Premium Plan!"
              : paymentStatus === "failed"
                ? "Payment Failed"
                : "Payment Was Not Completed"}
          </h3>
          <p className="payment-result__message">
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
    ? selectedPlan?.pricing.annual.displayPrice || "—"
    : selectedPlan?.pricing.monthly.displayPrice || "—";
  const billingPeriod = isAnnual ? "year" : "month";
  // Annual discount is set server-side; no badge when annual is just 12x monthly.
  const monthlyCents = selectedPlan?.pricing.monthly.priceInCents ?? 0;
  const annualCents = selectedPlan?.pricing.annual.priceInCents ?? 0;
  const annualSavingsPercent =
    monthlyCents > 0 && annualCents > 0
      ? Math.round((1 - annualCents / 12 / monthlyCents) * 100)
      : 0;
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
          disabled={isCheckingOut}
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
                Complete Your Setup
              </h3>
              <p className="onboarding-visual-card__description">
                Finalize your payment to activate your{" "}
                {selectedPlan?.name || "selected"} plan and start managing your
                properties.
              </p>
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
                {annualSavingsPercent > 0 ? (
                  <span className="billing-toggle__badge">
                    Save {annualSavingsPercent}%
                  </span>
                ) : null}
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
