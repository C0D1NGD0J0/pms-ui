"use client";

import Link from "next/link";
import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { LeaseListItem } from "@interfaces/lease.interface";
import {
  OnboardingFormValues,
  onboardingSchema,
} from "@validations/auth.validations";
import {
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  Button,
  Form,
} from "@components/FormElements";

import { useCompleteOnboarding } from "../hooks/useCompleteOnboarding";

interface OnboardingFormStepProps {
  cuid: string;
  activeLease: LeaseListItem | null;
  onSuccess: () => void;
}

const ROLE_CONFIG: Record<
  string,
  { icon: string; title: string; subtitle: string }
> = {
  tenant: {
    icon: "bx-home-heart",
    title: "Welcome to your new home",
    subtitle: "Let's get your account set up so you can access your portal.",
  },
  vendor: {
    icon: "bx-wrench",
    title: "Welcome aboard",
    subtitle: "Complete your setup to start receiving job assignments.",
  },
  default: {
    icon: "bx-user-check",
    title: "Welcome to the team",
    subtitle: "Complete your setup to access the platform.",
  },
};

export function OnboardingFormStep({
  cuid,
  activeLease,
  onSuccess,
}: OnboardingFormStepProps) {
  const { user } = useAuth();
  const role = user?.client?.role ?? "default";
  const config = ROLE_CONFIG[role] ?? ROLE_CONFIG.default;
  const clientName = user?.client?.clientDisplayName ?? "";

  const [values, setValues] = useState({
    tosAccepted: false,
    privacyAccepted: false,
    marketingAccepted: false,
    newPassword: "",
    confirmPassword: "",
    location: "",
    vendorAddress: { fullAddress: "" },
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { submit, isSubmitting, isError } = useCompleteOnboarding(cuid, {
    onSuccess,
  });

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
      location: values.location || undefined,
      vendorAddress:
        role === "vendor" && values.vendorAddress.fullAddress
          ? { fullAddress: values.vendorAddress.fullAddress }
          : undefined,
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
    <div className="onboarding-content">
      {/* ── Left panel: welcome info ── */}
      <div className="onboarding-content__visual">
        <div className="onboarding-visual-card">
          <div className="onboarding-visual-card__icon">
            <i className={`bx ${config.icon}`} />
          </div>
          <h3 className="onboarding-visual-card__title">{config.title}</h3>
          <p className="onboarding-visual-card__description">
            {clientName ? `${clientName} — ` : ""}
            {config.subtitle}
          </p>

          {role === "tenant" && activeLease && (
            <div className="onboarding-features-preview">
              {activeLease.propertyName && (
                <div className="onboarding-features-preview__item">
                  <Icon name="bx-building-house" />
                  <span>{activeLease.propertyName}</span>
                </div>
              )}
              {activeLease.unitNumber && (
                <div className="onboarding-features-preview__item">
                  <Icon name="bx-door-open" />
                  <span>Unit {activeLease.unitNumber}</span>
                </div>
              )}
              {activeLease.startDate && (
                <div className="onboarding-features-preview__item">
                  <Icon name="bx-calendar-check" />
                  <span>
                    Move-in:{" "}
                    {formatDate(activeLease.startDate, {
                      displayFormat: "shortMonth",
                    })}
                  </span>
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

      {/* ── Right panel: form ── */}
      <div className="onboarding-content__payment">
        <div className="onboarding-form-panel">
          <Form
            onSubmit={handleSubmit}
            id="onboarding-form"
            disabled={isSubmitting}
          >
            <div className="onboarding-form-panel__section">
              <h3 className="onboarding-form-panel__section-title">
                Policies &amp; Consent
              </h3>

              <Checkbox
                id="tos"
                name="tos"
                checked={values.tosAccepted}
                onChange={(e) =>
                  setValues((v) => ({ ...v, tosAccepted: e.target.checked }))
                }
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
                <small className="form-error">
                  {errors["policies.tos.accepted"]}
                </small>
              )}

              <Checkbox
                id="privacy"
                name="privacy"
                checked={values.privacyAccepted}
                onChange={(e) =>
                  setValues((v) => ({
                    ...v,
                    privacyAccepted: e.target.checked,
                  }))
                }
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
                <small className="form-error">
                  {errors["policies.privacy.accepted"]}
                </small>
              )}

              <Checkbox
                id="marketing"
                name="marketing"
                checked={values.marketingAccepted}
                onChange={(e) =>
                  setValues((v) => ({
                    ...v,
                    marketingAccepted: e.target.checked,
                  }))
                }
                label="I would like to receive product updates and marketing emails (optional)"
              />
            </div>

            <div className="onboarding-form-panel__section">
              <h3 className="onboarding-form-panel__section-title">
                Set Your Password{" "}
                <span className="onboarding-form-panel__section-optional">
                  (optional)
                </span>
              </h3>
              <p className="onboarding-form-panel__section-hint">
                A temporary password was sent to your email. You may set a new
                one now.
              </p>

              <FormField
                error={
                  errors.newPassword
                    ? { msg: errors.newPassword, touched: true }
                    : undefined
                }
              >
                <FormLabel htmlFor="newPassword" label="New Password" />
                <FormInput
                  id="newPassword"
                  type="password"
                  name="newPassword"
                  value={values.newPassword}
                  onChange={(e) =>
                    setValues((v) => ({ ...v, newPassword: e.target.value }))
                  }
                  hasError={!!errors.newPassword}
                />
              </FormField>

              <FormField
                error={
                  errors.confirmPassword
                    ? { msg: errors.confirmPassword, touched: true }
                    : undefined
                }
              >
                <FormLabel htmlFor="confirmPassword" label="Confirm Password" />
                <FormInput
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  value={values.confirmPassword}
                  onChange={(e) =>
                    setValues((v) => ({
                      ...v,
                      confirmPassword: e.target.value,
                    }))
                  }
                  hasError={!!errors.confirmPassword}
                />
              </FormField>
            </div>

            {role === "vendor" && (
              <div className="onboarding-form-panel__section">
                <h3 className="onboarding-form-panel__section-title">
                  Business Address{" "}
                  <span className="onboarding-form-panel__section-optional">
                    (optional)
                  </span>
                </h3>
                <p className="onboarding-form-panel__section-hint">
                  Used to match you with nearby job requests.
                </p>
                <FormField
                  error={
                    errors["vendorAddress.fullAddress"]
                      ? {
                          msg: errors["vendorAddress.fullAddress"],
                          touched: true,
                        }
                      : undefined
                  }
                >
                  <FormLabel htmlFor="vendorFullAddress" label="Full Address" />
                  <FormInput
                    id="vendorFullAddress"
                    name="vendorFullAddress"
                    type="text"
                    placeholder="123 Main St, City, Province, Postal Code"
                    value={values.vendorAddress.fullAddress}
                    onChange={(e) =>
                      setValues((v) => ({
                        ...v,
                        vendorAddress: { fullAddress: e.target.value },
                      }))
                    }
                  />
                </FormField>
              </div>
            )}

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
                disabled={
                  !values.tosAccepted || !values.privacyAccepted || isSubmitting
                }
                loading={isSubmitting}
              />
            </div>
          </Form>
        </div>
      </div>
    </div>
  );
}
