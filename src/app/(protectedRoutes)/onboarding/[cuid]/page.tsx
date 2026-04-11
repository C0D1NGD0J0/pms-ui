"use client";

import Link from "next/link";
import React, { useState, use, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { OnboardingFormValues, onboardingSchema } from "@validations/auth.validations";
import {
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  Button,
  Form,
} from "@components/FormElements";
import { useAuth } from "@store/auth.store";
import { authService } from "@services/auth";
import { Loading } from "@components/Loading";
import { useCompleteOnboarding } from "./hooks/useCompleteOnboarding";

interface OnboardingPageProps {
  params: Promise<{ cuid: string }>;
}

export default function OnboardingPage({ params }: OnboardingPageProps) {
  const { cuid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  type Step = "form" | "vendor-payout" | "tenant-payment";
  const [step, setStep] = useState<Step>("form");

  const [values, setValues] = useState({
    tosAccepted: false,
    privacyAccepted: false,
    marketingAccepted: false,
    newPassword: "",
    confirmPassword: "",
    lang: "",
    timeZone: "",
    location: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Tenant payment state
  const [paymentSetupLoading, setPaymentSetupLoading] = useState(false);
  const [paymentSetupData, setPaymentSetupData] = useState<{
    requiresSetup: boolean;
    url?: string;
    paymentMethod?: string;
    reason?: string;
  } | null>(null);

  const redirectToDashboard = useCallback(() => {
    router.replace(`/client/${cuid}/dashboard`);
  }, [router, cuid]);

  // Handle return from Stripe-hosted setup page
  useEffect(() => {
    const paymentSetup = searchParams.get("payment_setup");
    if (paymentSetup === "complete") {
      redirectToDashboard();
    }
  }, [searchParams, redirectToDashboard]);

  // After form success — determine next step based on role
  const handleFormSuccess = useCallback(() => {
    const role = user?.client?.role;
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
  }, [user, redirectToDashboard]);

  const { submit, isSubmitting, isError } = useCompleteOnboarding(cuid, {
    onSuccess: handleFormSuccess,
  });

  // Fetch setupPaymentIntent when entering tenant-payment step
  useEffect(() => {
    if (step !== "tenant-payment") return;

    setPaymentSetupLoading(true);

    const successUrl = `${window.location.origin}/onboarding/${cuid}?payment_setup=complete`;
    const cancelUrl = `${window.location.origin}/onboarding/${cuid}`;

    authService
      .setupPaymentIntent(cuid, successUrl, cancelUrl)
      .then((res) => {
        const data = res.data;
        if (!data.requiresSetup && data.reason === "no_active_lease") {
          redirectToDashboard();
          return;
        }
        if (data.requiresSetup && data.url) {
          // Redirect to Stripe-hosted checkout session
          window.location.href = data.url;
          return;
        }
        setPaymentSetupData(data);
      })
      .catch(() => {
        // On error: skip payment step rather than blocking onboarding completion
        redirectToDashboard();
      })
      .finally(() => setPaymentSetupLoading(false));
  }, [step, cuid, redirectToDashboard]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const payload: OnboardingFormValues = {
      policies: {
        tos: { accepted: values.tosAccepted as true },
        privacy: { accepted: values.privacyAccepted as true },
        marketing: { accepted: values.marketingAccepted },
      },
      newPassword: values.newPassword || undefined,
      confirmPassword: values.confirmPassword || undefined,
      lang: values.lang || undefined,
      timeZone: values.timeZone || undefined,
      location: values.location || undefined,
    };

    const result = onboardingSchema.safeParse(payload);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        fieldErrors[err.path.join(".")] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    submit(result.data);
  };

  // ── Vendor payout step ───────────────────────────────────────────────────
  if (step === "vendor-payout") {
    const vuid = user?.vendorInfo?.vuid ?? "";
    return (
      <div className="onboarding-page">
        <div className="onboarding-page__container">
          <div className="onboarding-page__header">
            <h1 className="onboarding-page__title">Set Up Your Payout Account</h1>
            <p className="onboarding-page__subtitle">
              To receive payments for completed jobs you need to connect a payout
              account. This only takes a few minutes.
            </p>
          </div>

          <section className="onboarding-page__section">
            <div className="info-card info-card--payout">
              <i className="bx bx-dollar-circle info-card__icon" />
              <div className="info-card__body">
                <h3>Payout account required</h3>
                <p>
                  Your account requires a payout account to receive job payments.
                  Click below to start the setup process on our secure payment
                  provider.
                </p>
              </div>
            </div>
          </section>

          <div className="btn-group">
            <Link
              href={`/vendors/${vuid}/payout-setup`}
              className="btn btn-primary btn-full"
            >
              Set up payout account
            </Link>
            <button
              type="button"
              onClick={redirectToDashboard}
              className="btn btn-ghost btn-full"
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Tenant payment step ──────────────────────────────────────────────────
  if (step === "tenant-payment") {
    // Show loader while fetching session or while redirecting to Stripe
    if (paymentSetupLoading || !paymentSetupData) {
      return <Loading description="Setting up payment method..." size="regular" />;
    }

    // Non-electronic lease — show informational card
    return (
      <div className="onboarding-page">
        <div className="onboarding-page__container">
          <div className="onboarding-page__header">
            <h1 className="onboarding-page__title">Payment Method</h1>
          </div>

          <section className="onboarding-page__section">
            <div className="info-card info-card--payment">
              <i className="bx bx-info-circle info-card__icon" />
              <div className="info-card__body">
                <h3>Payment arrangement</h3>
                <p>
                  Your lease uses{" "}
                  <strong>{paymentSetupData.paymentMethod}</strong> for rent
                  payments. Please arrange payments directly with your property
                  manager as agreed in your lease.
                </p>
              </div>
            </div>
          </section>

          <div className="btn-group">
            <Button
              label="Got it"
              className="btn btn-primary btn-full"
              type="button"
              onClick={redirectToDashboard}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── Step 1: Onboarding form ──────────────────────────────────────────────
  return (
    <div className="onboarding-page">
      <div className="onboarding-page__container">
        <div className="onboarding-page__header">
          <h1 className="onboarding-page__title">Welcome — Complete Your Setup</h1>
          <p className="onboarding-page__subtitle">
            Before you get started, please review and accept the following policies.
          </p>
        </div>

        <Form onSubmit={handleSubmit} id="onboarding-form" disabled={isSubmitting}>
          {/* Consent section */}
          <section className="onboarding-page__section">
            <h2 className="onboarding-page__section-title">Policies &amp; Consent</h2>

            <Checkbox
              id="tos"
              name="tos"
              checked={values.tosAccepted}
              onChange={(e) => setValues((v) => ({ ...v, tosAccepted: e.target.checked }))}
              required
              label={
                <>
                  I accept the{" "}
                  <Link href="/terms" className="link" target="_blank">
                    Terms of Service
                  </Link>{" "}
                  <span className="text-danger">*</span>
                </>
              }
            />
            {errors["policies.tos.accepted"] && (
              <small className="form-error">{errors["policies.tos.accepted"]}</small>
            )}

            <Checkbox
              id="privacy"
              name="privacy"
              checked={values.privacyAccepted}
              onChange={(e) => setValues((v) => ({ ...v, privacyAccepted: e.target.checked }))}
              required
              label={
                <>
                  I accept the{" "}
                  <Link href="/privacy" className="link" target="_blank">
                    Privacy Policy
                  </Link>{" "}
                  <span className="text-danger">*</span>
                </>
              }
            />
            {errors["policies.privacy.accepted"] && (
              <small className="form-error">{errors["policies.privacy.accepted"]}</small>
            )}

            <Checkbox
              id="marketing"
              name="marketing"
              checked={values.marketingAccepted}
              onChange={(e) => setValues((v) => ({ ...v, marketingAccepted: e.target.checked }))}
              label="I would like to receive product updates and marketing emails (optional)"
            />
          </section>

          {/* Password section */}
          <section className="onboarding-page__section">
            <h2 className="onboarding-page__section-title">Set Your Password (optional)</h2>
            <p className="onboarding-page__section-hint">
              A temporary password was sent to your email. You may set a new one now.
            </p>

            <FormField error={errors.newPassword ? { msg: errors.newPassword, touched: true } : undefined}>
              <FormLabel htmlFor="newPassword" label="New Password" />
              <FormInput
                id="newPassword"
                type="password"
                name="newPassword"
                value={values.newPassword}
                onChange={(e) => setValues((v) => ({ ...v, newPassword: e.target.value }))}
                hasError={!!errors.newPassword}
              />
            </FormField>

            <FormField error={errors.confirmPassword ? { msg: errors.confirmPassword, touched: true } : undefined}>
              <FormLabel htmlFor="confirmPassword" label="Confirm Password" />
              <FormInput
                id="confirmPassword"
                type="password"
                name="confirmPassword"
                value={values.confirmPassword}
                onChange={(e) => setValues((v) => ({ ...v, confirmPassword: e.target.value }))}
                hasError={!!errors.confirmPassword}
              />
            </FormField>
          </section>

          {/* Preferences section */}
          <section className="onboarding-page__section">
            <h2 className="onboarding-page__section-title">Preferences (optional)</h2>

            <FormField error={errors.location ? { msg: errors.location, touched: true } : undefined}>
              <FormLabel htmlFor="location" label="Location" />
              <FormInput
                id="location"
                type="text"
                name="location"
                placeholder="e.g. Lagos, Nigeria"
                value={values.location}
                onChange={(e) => setValues((v) => ({ ...v, location: e.target.value }))}
                hasError={!!errors.location}
              />
            </FormField>
          </section>

          {isError && (
            <p className="form-error" role="alert">
              Something went wrong. Please try again.
            </p>
          )}

          <div className="btn-group">
            <Button
              label={isSubmitting ? "Saving..." : "Complete Setup"}
              className="btn btn-primary btn-full"
              type="submit"
              disabled={!values.tosAccepted || !values.privacyAccepted || isSubmitting}
              loading={isSubmitting}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
