"use client";

import { useAuth } from "@store/auth.store";
import { useSearchParams, useRouter } from "next/navigation";
import React, { useCallback, useEffect, useState, use } from "react";

import { VendorPayoutStep } from "./view/VendorPayoutStep";
import { TenantPaymentStep } from "./view/TenantPaymentStep";
import { OnboardingFormStep } from "./view/OnboardingFormStep";
import { useTenantOnboardingPayment } from "./hooks/useTenantOnboardingPayment";

interface OnboardingPageProps {
  params: Promise<{ cuid: string }>;
}

type Step = "form" | "tenant-payment" | "vendor-payout";

export default function OnboardingPage({ params }: OnboardingPageProps) {
  const { cuid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const role = user?.client?.role;

  // ?payment_setup=complete is set by Stripe after bank account linking
  const paymentSetupComplete = searchParams.get("payment_setup") === "complete";

  const [step, setStep] = useState<Step>(() =>
    paymentSetupComplete ? "tenant-payment" : "form"
  );

  const { activeLease } = useTenantOnboardingPayment(cuid);

  const redirectToDashboard = useCallback(() => {
    const activeCuid = user?.client?.cuid ?? cuid;

    if (role === "tenant") {
      router.replace(`/tenants/${activeCuid}/${user!.uid}/dashboard`);
    } else if (role === "vendor") {
      const vendorUid = user?.vendorInfo?.vuid ?? user!.uid;
      router.replace(`/vendors/${activeCuid}/${vendorUid}/dashboard`);
    } else {
      router.replace(`/dashboard/${activeCuid}`);
    }
  }, [router, cuid, user, role]);

  // The URL's account must be the signed-in user's own; anything else goes to theirs
  const ownCuid = user?.client?.cuid;
  useEffect(() => {
    if (ownCuid && ownCuid !== cuid) router.replace(`/onboarding/${ownCuid}`);
  }, [ownCuid, cuid, router]);

  // If Stripe redirects back, go straight to the payment step
  useEffect(() => {
    if (paymentSetupComplete && step !== "tenant-payment") {
      setStep("tenant-payment");
    }
  }, [paymentSetupComplete, step]);

  const handleFormSuccess = useCallback(() => {
    const vendorPayoutMode = user?.client?.vendorPayoutMode;
    const vendorInfo = user?.vendorInfo;

    const needsVendorPayout =
      role === "vendor" &&
      vendorInfo?.isPrimaryVendor === true &&
      vendorPayoutMode === "express" &&
      !vendorInfo?.payoutAccount?.isSetup;

    if (needsVendorPayout) {
      setStep("vendor-payout");
      return;
    }

    if (role === "tenant") {
      setStep("tenant-payment");
      return;
    }

    redirectToDashboard();
  }, [user, role, redirectToDashboard]);

  // Step progress: tenants and vendors see 2 steps, others see 1
  const totalSteps = role === "tenant" || role === "vendor" ? 2 : 1;
  const currentStep = step === "form" ? 1 : 2;

  // Redirecting to the user's own account; render nothing for someone else's
  if (ownCuid && ownCuid !== cuid) return null;

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-container">
        {/* Step progress indicator */}
        {totalSteps > 1 && (
          <div className="onboarding-progress">
            {Array.from({ length: totalSteps }, (_, i) => (
              <div
                key={i}
                className={[
                  "onboarding-progress__step",
                  i + 1 < currentStep ? "onboarding-progress__step--done" : "",
                  i + 1 === currentStep
                    ? "onboarding-progress__step--active"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
            ))}
          </div>
        )}

        {step === "form" && (
          <OnboardingFormStep
            cuid={cuid}
            activeLease={activeLease}
            onSuccess={handleFormSuccess}
          />
        )}

        {step === "tenant-payment" && (
          <TenantPaymentStep
            cuid={cuid}
            paymentSetupComplete={paymentSetupComplete}
            onDashboard={redirectToDashboard}
          />
        )}

        {step === "vendor-payout" && (
          <VendorPayoutStep onDashboard={redirectToDashboard} />
        )}
      </div>
    </div>
  );
}
