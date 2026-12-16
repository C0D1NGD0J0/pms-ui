"use client";

import { Icon } from "@components/Icon";
import React, { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { authService } from "@services/auth";
import { Loading } from "@components/Loading";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { useMutation } from "@tanstack/react-query";
import { bankSetupFlag } from "@utils/bankSetupFlag";
import { formatCurrency } from "@utils/currencyMapper";

import { useTenantOnboardingPayment } from "../hooks/useTenantOnboardingPayment";

interface TenantPaymentStepProps {
  cuid: string;
  paymentSetupComplete: boolean;
  onDashboard: () => void;
}

export function TenantPaymentStep({
  cuid,
  paymentSetupComplete,
  onDashboard,
}: TenantPaymentStepProps) {
  const { user } = useAuth();
  const tCard = useTranslations("tenantPortal.payments.firstCardPayment");

  const {
    activeLease,
    isLoadingLease,
    chargeFirstPayment,
    isCharging,
    isCharged,
    isChargeError,
    chargeResult,
  } = useTenantOnboardingPayment(cuid);

  const {
    mutate: setupPayment,
    isPending: isSettingUp,
    data: paymentSetupData,
    isError: isSetupError,
    error: setupError,
  } = useMutation({
    mutationFn: () => {
      const successUrl = `${window.location.origin}/onboarding/${cuid}?payment_setup=complete`;
      const cancelUrl = `${window.location.origin}/onboarding/${cuid}`;
      return authService.setupPaymentIntent(cuid, successUrl, cancelUrl);
    },
    onSuccess: (data) => {
      if (data.requiresSetup && data.url) {
        window.location.href = data.url;
      }
    },
  });

  // No auto-charge on Stripe return — tenant must explicitly click "Pay Now"

  // If charge skipped (no lease or already charged), go to dashboard
  useEffect(() => {
    if (isCharged && chargeResult?.skipped) {
      onDashboard();
    }
  }, [isCharged, chargeResult, onDashboard]);

  // Loading lease data
  if (isLoadingLease) {
    return (
      <Loading description="Loading your lease details..." size="regular" />
    );
  }

  // Processing charge — shown only after tenant explicitly clicks "Pay Now"
  if (isCharging) {
    return (
      <Loading description="Processing your first payment..." size="regular" />
    );
  }

  // State B — bank linked, awaiting explicit tenant confirmation
  if (paymentSetupComplete && !isCharged && !isChargeError) {
    const pmName = user?.client?.clientDisplayName ?? "your property manager";
    const rentAmount = activeLease
      ? formatCurrency(activeLease.rentAmount, activeLease.currency)
      : null;

    return (
      <div className="onboarding-content">
        <div className="onboarding-content__visual">
          <div className="onboarding-visual-card">
            <div className="onboarding-visual-card__icon">
              <Icon name="bx-check-circle" />
            </div>
            <h3 className="onboarding-visual-card__title">
              Bank account linked!
            </h3>
            <p className="onboarding-visual-card__description">
              Your bank account has been successfully verified. Review the
              payment details below before authorizing your first charge.
            </p>
            {activeLease && (
              <div className="onboarding-lease-card">
                {activeLease.propertyName && (
                  <div className="onboarding-lease-card__row">
                    <span className="onboarding-lease-card__label">
                      <Icon name="bx-building-house" /> Property
                    </span>
                    <span className="onboarding-lease-card__value">
                      {activeLease.propertyName}
                    </span>
                  </div>
                )}
                {activeLease.unitNumber && (
                  <div className="onboarding-lease-card__row">
                    <span className="onboarding-lease-card__label">
                      <Icon name="bx-door-open" /> Unit
                    </span>
                    <span className="onboarding-lease-card__value">
                      Unit {activeLease.unitNumber}
                    </span>
                  </div>
                )}
                {rentAmount && (
                  <>
                    <div className="onboarding-lease-card__divider" />
                    <div className="onboarding-lease-card__row onboarding-lease-card__row--total">
                      <span className="onboarding-lease-card__label">
                        First Month&apos;s Rent
                      </span>
                      <span className="onboarding-lease-card__value">
                        {rentAmount}
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="onboarding-content__payment">
          <div className="onboarding-form-panel">
            <div className="onboarding-form-panel__section">
              <h3 className="onboarding-form-panel__section-title">
                Authorize Payment
              </h3>
              <p className="onboarding-form-panel__section-hint">
                By clicking <strong>Pay Now</strong>, you authorize {pmName} to
                charge your linked bank account for your first month&apos;s rent
                and any applicable security deposit as outlined in your lease
                agreement. This charge cannot be reversed once processed.
              </p>
            </div>
            <div className="btn-group">
              <Button
                label="Pay Now"
                className="btn btn-primary btn-full"
                type="button"
                onClick={() => chargeFirstPayment()}
              />
              <button
                type="button"
                className="btn btn-ghost btn-full"
                onClick={onDashboard}
              >
                Pay later
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Charge success — show confirmation
  if (isCharged && chargeResult && !chargeResult.skipped) {
    const formattedAmount =
      chargeResult.baseAmount && chargeResult.currency
        ? formatCurrency(chargeResult.baseAmount, chargeResult.currency)
        : null;

    return (
      <div className="onboarding-content">
        <div className="onboarding-content__visual">
          <div className="onboarding-visual-card">
            <div className="onboarding-visual-card__icon">
              <Icon name="bx-check-shield" />
            </div>
            <h3 className="onboarding-visual-card__title">
              You&apos;re all set!
            </h3>
            <p className="onboarding-visual-card__description">
              Your bank account has been linked and your first payment is being
              processed.
            </p>
            <div className="onboarding-check-list">
              <div className="onboarding-check-list__item">
                <Icon name="bx-check-circle" />
                <span>Bank account linked</span>
              </div>
              <div className="onboarding-check-list__item">
                <Icon name="bx-check-circle" />
                <span>First payment initiated</span>
              </div>
              <div className="onboarding-check-list__item">
                <Icon name="bx-check-circle" />
                <span>Autopay enabled</span>
              </div>
            </div>
          </div>
        </div>

        <div className="onboarding-content__payment">
          <div className="onboarding-form-panel">
            <div className="onboarding-form-panel__section">
              <h3 className="onboarding-form-panel__section-title">
                Payment Confirmed
              </h3>
              {formattedAmount && (
                <div className="onboarding-payment-box__summary">
                  <div className="onboarding-payment-box__row onboarding-payment-box__row--total">
                    <span>Total Charged</span>
                    <span>{formattedAmount}</span>
                  </div>
                </div>
              )}
              <p className="onboarding-form-panel__section-hint">
                Your first month&apos;s rent and security deposit have been
                initiated. Rent will auto-charge on your due date each month.
              </p>
            </div>

            <div className="btn-group">
              <Button
                label="Go to Dashboard"
                className="btn btn-primary btn-full"
                type="button"
                onClick={onDashboard}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Charge error — show error + retry
  if (isChargeError) {
    return (
      <div className="onboarding-content">
        <div className="onboarding-content__visual">
          <div className="onboarding-visual-card">
            <div className="onboarding-visual-card__icon">
              <Icon name="bx-error-circle" />
            </div>
            <h3 className="onboarding-visual-card__title">Payment issue</h3>
            <p className="onboarding-visual-card__description">
              Your bank was linked successfully, but we couldn&apos;t process
              the first payment automatically.
            </p>
          </div>
        </div>

        <div className="onboarding-content__payment">
          <div className="onboarding-form-panel">
            <div className="onboarding-form-panel__section">
              <h3 className="onboarding-form-panel__section-title">
                Payment failed
              </h3>
              <p className="onboarding-form-panel__section-hint">
                Please retry below or contact your property manager if the issue
                persists.
              </p>
            </div>
            <div className="btn-group">
              <Button
                label="Retry Payment"
                className="btn btn-primary btn-full"
                type="button"
                onClick={() => chargeFirstPayment()}
                loading={isCharging}
              />
              <button
                type="button"
                className="btn btn-ghost btn-full"
                onClick={onDashboard}
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Setup error: processor not configured
  const setupErrorStatus = (setupError as { response?: { status?: number } })
    ?.response?.status;
  const setupErrorMsg: string =
    (setupError as { response?: { data?: { message?: string } } })?.response
      ?.data?.message ?? "";
  const processorNotConfigured =
    isSetupError &&
    setupErrorStatus === 404 &&
    setupErrorMsg.toLowerCase().includes("payment processor");

  if (
    processorNotConfigured ||
    paymentSetupData?.reason === "processor_not_configured"
  ) {
    return (
      <div className="onboarding-content">
        <div className="onboarding-content__visual">
          <div className="onboarding-visual-card">
            <div className="onboarding-visual-card__icon">
              <Icon name="bx-time-five" />
            </div>
            <h3 className="onboarding-visual-card__title">
              Online payments coming soon
            </h3>
            <p className="onboarding-visual-card__description">
              Your property manager is still setting up online payments. You can
              access your portal now — we&apos;ll let you know when it&apos;s
              ready.
            </p>
          </div>
        </div>

        <div className="onboarding-content__payment">
          <div className="onboarding-form-panel">
            <div className="onboarding-form-panel__section">
              <h3 className="onboarding-form-panel__section-title">
                No action needed
              </h3>
              <p className="onboarding-form-panel__section-hint">
                Your account is ready. Arrange your first payment directly with
                your property manager until online payments are available.
              </p>
            </div>
            <div className="btn-group">
              <Button
                label="Go to Dashboard"
                className="btn btn-primary btn-full"
                type="button"
                onClick={onDashboard}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Paystack: no bank to link — the card from the first card payment is saved for autopay
  if (paymentSetupData?.reason === "card_saved_on_first_payment") {
    return (
      <div className="onboarding-content">
        <div className="onboarding-content__visual">
          <div className="onboarding-visual-card">
            <div className="onboarding-visual-card__icon">
              <Icon name="bx-credit-card" />
            </div>
            <h3 className="onboarding-visual-card__title">{tCard("title")}</h3>
            <p className="onboarding-visual-card__description">
              {tCard("description")}
            </p>
          </div>
        </div>

        <div className="onboarding-content__payment">
          <div className="onboarding-form-panel">
            <div className="onboarding-form-panel__section">
              <h3 className="onboarding-form-panel__section-title">
                {tCard("noActionTitle")}
              </h3>
              <p className="onboarding-form-panel__section-hint">
                {tCard("noActionHint")}
              </p>
            </div>
            <div className="btn-group">
              <Button
                label={tCard("goToDashboard")}
                className="btn btn-primary btn-full"
                type="button"
                onClick={onDashboard}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Manual payment method
  if (
    paymentSetupData &&
    !paymentSetupData.requiresSetup &&
    paymentSetupData.paymentMethod
  ) {
    const methodLabel = paymentSetupData.paymentMethod
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    return (
      <div className="onboarding-content">
        <div className="onboarding-content__visual">
          <div className="onboarding-visual-card">
            <div className="onboarding-visual-card__icon">
              <Icon name="bx-credit-card" />
            </div>
            <h3 className="onboarding-visual-card__title">
              How you&apos;ll pay rent
            </h3>
            <p className="onboarding-visual-card__description">
              Your lease uses <strong>{methodLabel}</strong> for rent payments.
            </p>
            {activeLease && (
              <div className="onboarding-features-preview">
                {activeLease.propertyName && (
                  <div className="onboarding-features-preview__item">
                    <Icon name="bx-building-house" />
                    <span>{activeLease.propertyName}</span>
                  </div>
                )}
                {activeLease.rentAmount > 0 && (
                  <div className="onboarding-features-preview__item">
                    <Icon name="bx-dollar-circle" />
                    <span>
                      {formatCurrency(
                        activeLease.rentAmount,
                        activeLease.currency
                      )}{" "}
                      / month
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="onboarding-content__payment">
          <div className="onboarding-form-panel">
            <div className="onboarding-form-panel__section">
              <h3 className="onboarding-form-panel__section-title">
                Payment arrangement
              </h3>
              <p className="onboarding-form-panel__section-hint">
                Please arrange rent payments directly with your property manager
                as agreed in your lease.
              </p>
            </div>
            <div className="btn-group">
              <Button
                label="Got it, go to Dashboard"
                className="btn btn-primary btn-full"
                type="button"
                onClick={onDashboard}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default: State A — bank setup prompt
  const pmName = user?.client?.clientDisplayName;

  return (
    <div className="onboarding-content">
      {/* Left panel: lease summary + first payment breakdown */}
      <div className="onboarding-content__visual">
        <div className="onboarding-visual-card">
          <div className="onboarding-visual-card__icon">
            <Icon name="bx-bank" />
          </div>
          <h3 className="onboarding-visual-card__title">First Payment</h3>
          <p className="onboarding-visual-card__description">
            {pmName
              ? `${pmName} collects rent electronically.`
              : "Your lease uses electronic rent collection."}
          </p>

          {activeLease && (
            <div className="onboarding-lease-card">
              {activeLease.propertyName && (
                <div className="onboarding-lease-card__row">
                  <span className="onboarding-lease-card__label">
                    <Icon name="bx-building-house" /> Property
                  </span>
                  <span className="onboarding-lease-card__value">
                    {activeLease.propertyName}
                  </span>
                </div>
              )}
              {activeLease.unitNumber && (
                <div className="onboarding-lease-card__row">
                  <span className="onboarding-lease-card__label">
                    <Icon name="bx-door-open" /> Unit
                  </span>
                  <span className="onboarding-lease-card__value">
                    Unit {activeLease.unitNumber}
                  </span>
                </div>
              )}
              {activeLease.startDate && (
                <div className="onboarding-lease-card__row">
                  <span className="onboarding-lease-card__label">
                    <Icon name="bx-calendar-check" /> Move-in
                  </span>
                  <span className="onboarding-lease-card__value">
                    {formatDate(activeLease.startDate, {
                      displayFormat: "shortMonth",
                    })}
                  </span>
                </div>
              )}
              {activeLease.rentAmount > 0 && (
                <>
                  <div className="onboarding-lease-card__divider" />
                  <div className="onboarding-lease-card__row onboarding-lease-card__row--total">
                    <span className="onboarding-lease-card__label">
                      Monthly Rent
                    </span>
                    <span className="onboarding-lease-card__value">
                      {formatCurrency(
                        activeLease.rentAmount,
                        activeLease.currency
                      )}{" "}
                      / mo
                    </span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right panel: bank setup CTA */}
      <div className="onboarding-content__payment">
        <div className="onboarding-form-panel">
          <div className="onboarding-form-panel__section">
            <h3 className="onboarding-form-panel__section-title">
              Set Up Autopay
            </h3>
            <p className="onboarding-form-panel__section-hint">
              Link your bank account so rent is paid automatically on the due
              date. You&apos;ll be redirected to our secure payment provider —
              this takes about two minutes.
            </p>
          </div>

          <div className="btn-group">
            <Button
              label={isSettingUp ? "Redirecting..." : "Link Bank Account"}
              className="btn btn-primary btn-full"
              type="button"
              onClick={() => setupPayment()}
              loading={isSettingUp}
              disabled={isSettingUp}
            />
            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={() => {
                if (user?.uid) bankSetupFlag.set(user.uid);
                onDashboard();
              }}
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
