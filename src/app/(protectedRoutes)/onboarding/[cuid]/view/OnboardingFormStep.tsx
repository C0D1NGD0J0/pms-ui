"use client";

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
      vendorAddress:
        role === "vendor" && values.vendorAddress.fullAddress
          ? { fullAddress: values.vendorAddress.fullAddress }
          : undefined,
    };

    const result = onboardingSchema.safeParse(payload);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((err) => {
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
                You&apos;re almost there
              </h3>
              <p className="onboarding-form-panel__section-hint">
                Your account is ready. Finish setup to open your portal.
              </p>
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
                disabled={isSubmitting}
                loading={isSubmitting}
              />
            </div>
          </Form>
        </div>
      </div>
    </div>
  );
}
