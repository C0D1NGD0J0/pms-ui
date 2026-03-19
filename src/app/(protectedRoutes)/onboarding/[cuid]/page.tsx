"use client";

import Link from "next/link";
import React, { useState, use } from "react";
import { OnboardingFormValues, onboardingSchema } from "@validations/auth.validations";
import {
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  Button,
  Form,
} from "@components/FormElements";

import { useCompleteOnboarding } from "./hooks/useCompleteOnboarding";

interface OnboardingPageProps {
  params: Promise<{ cuid: string }>;
}

export default function OnboardingPage({ params }: OnboardingPageProps) {
  const { cuid } = use(params);
  const { submit, isSubmitting, isError } = useCompleteOnboarding(cuid);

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
