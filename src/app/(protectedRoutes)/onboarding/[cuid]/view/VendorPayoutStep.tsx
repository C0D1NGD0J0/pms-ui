"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { useVendorPayoutActions } from "@vendorsPortal/dashboard/hooks/useVendorPayoutActions";

interface VendorPayoutStepProps {
  onDashboard: () => void;
}

export function VendorPayoutStep({ onDashboard }: VendorPayoutStepProps) {
  const { user } = useAuth();
  const vuid = user?.vendorInfo?.vuid ?? "";
  const uid = user?.uid ?? "";
  const cuid = user?.client?.cuid ?? "";

  const t = useTranslations("vendorPortal.payoutSetup.bankTransfer");
  const { initiateOnboarding, isInitiating, isBankTransfer } =
    useVendorPayoutActions({
      cuid,
      vuid,
      uid,
    });

  return (
    <div className="onboarding-content">
      {/* Left panel */}
      <div className="onboarding-content__visual">
        <div className="onboarding-visual-card">
          <div className="onboarding-visual-card__icon">
            <Icon name="bx-dollar-circle" />
          </div>
          <h3 className="onboarding-visual-card__title">
            Get paid for your work
          </h3>
          <p className="onboarding-visual-card__description">
            Connect a payout account to receive payments for completed jobs
            directly to your bank.
          </p>
          <div className="onboarding-features-preview">
            <div className="onboarding-features-preview__item">
              <Icon name="bx-check-circle" />
              <span>Fast, secure payouts</span>
            </div>
            <div className="onboarding-features-preview__item">
              <Icon name="bx-check-circle" />
              <span>Automatic transfers on approval</span>
            </div>
            <div className="onboarding-features-preview__item">
              <Icon name="bx-check-circle" />
              <span>Full payment history in your portal</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="onboarding-content__payment">
        <div className="onboarding-form-panel">
          <div className="onboarding-form-panel__section">
            <h3 className="onboarding-form-panel__section-title">
              Payout Account Required
            </h3>
            <p className="onboarding-form-panel__section-hint">
              {isBankTransfer ? (
                t("description")
              ) : (
                <>
                  You&apos;ll be redirected to our secure payment provider to
                  connect your bank account. This only needs to be done once and
                  takes about two minutes.
                </>
              )}
            </p>
          </div>

          <div className="btn-group">
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => initiateOnboarding()}
              disabled={isInitiating}
            >
              {isInitiating ? "Redirecting..." : "Set Up Payout Account"}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={onDashboard}
              disabled={isInitiating}
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
