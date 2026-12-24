"use client";
import React from "react";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { ISignupForm } from "@interfaces/auth.interface";
import {
  LocationFieldWithDetect,
  FieldActionButton,
  AuthIconInput,
  Checkbox,
} from "@components/FormElements";

export interface LocationCountry {
  code: string;
  name: string;
  currency: string;
  isSupported: boolean;
}

export default function UserInfo({
  formContext,
  onChange,
  onChangePlan,
  selectedPlan,
  locationCountry,
}: {
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | string,
    field?: keyof ISignupForm
  ) => void;
  formContext: UseFormReturnType<
    ISignupForm,
    (values: ISignupForm) => ISignupForm
  >;
  onChangePlan?: () => void;
  selectedPlan?: string | null;
  locationCountry?: LocationCountry | null;
}) {
  const t = useTranslations("auth.register.location");
  // The country sets the account's currency and how rent is collected, and can't be changed
  // once payments are set up — so say which country the account will be in before submitting
  const locationHint = !locationCountry
    ? t("hint")
    : locationCountry.isSupported
      ? t("accountCountry", {
          country: locationCountry.name,
          currency: locationCountry.currency,
        })
      : t("countryUnavailable", { country: locationCountry.name });

  return (
    <>
      <div className="auth-form-grid">
        <AuthIconInput
          label="First Name"
          type="text"
          icon="bx-user"
          placeholder="Enter first name"
          name="firstName"
          value={formContext.values.firstName}
          onChange={onChange}
          error={formContext.errors.firstName as string}
        />
        <AuthIconInput
          label="Last Name"
          type="text"
          icon="bx-user"
          placeholder="Enter last name"
          name="lastName"
          value={formContext.values.lastName}
          onChange={onChange}
          error={formContext.errors.lastName as string}
        />
      </div>

      <AuthIconInput
        type="text"
        icon="bx-user"
        name="displayName"
        onChange={onChange}
        label="Display Name"
        value={formContext.values.displayName}
        error={formContext.errors.displayName as string}
        placeholder="Enter display name, as it will appear on your profile/tenant view."
      />

      <AuthIconInput
        label="Email Address"
        type="email"
        icon="bx-envelope"
        placeholder="Enter your email"
        name="email"
        value={formContext.values.email}
        onChange={onChange}
        error={formContext.errors.email as string}
        autoComplete="email"
      />

      <AuthIconInput
        label="Phone Number (Optional)"
        type="tel"
        icon="bx-phone"
        placeholder="Enter phone number"
        name="phoneNumber"
        value={formContext.values.phoneNumber}
        onChange={onChange}
        error={formContext.errors.phoneNumber as string}
        autoComplete="tel"
      />

      <LocationFieldWithDetect
        label={t("label")}
        placeholder={t("placeholder")}
        value={formContext.values.location}
        onChange={(location) => onChange(location, "location")}
        error={formContext.errors.location as string}
        hint={locationHint}
      />

      <div className="auth-field-with-action">
        <AuthIconInput
          label="Account Type"
          type="text"
          icon="bx-briefcase"
          placeholder="Select a plan"
          name="accountType"
          value={
            selectedPlan
              ? selectedPlan.charAt(0).toUpperCase() + selectedPlan.slice(1)
              : ""
          }
          onChange={() => {}}
          disabled={true}
          error={
            formContext.errors.accountType
              ? String(formContext.errors.accountType)
              : undefined
          }
        />
        {onChangePlan && (
          <FieldActionButton onClick={onChangePlan} label="Change Plan" />
        )}
      </div>

      <div className="auth-consent-group">
        <div>
          <Checkbox
            id="termsAccepted"
            name="termsAccepted"
            checked={formContext.values.termsAccepted}
            onChange={(e) => onChange(e, "termsAccepted" as keyof ISignupForm)}
            label={
              <>
                I agree to the{" "}
                <a href="/terms" target="_blank" rel="noopener noreferrer">
                  Terms of Service
                </a>{" "}
                and{" "}
                <a href="/privacy" target="_blank" rel="noopener noreferrer">
                  Privacy Policy
                </a>
              </>
            }
          />
        </div>
        <div>
          <Checkbox
            id="dataProcessingConsent"
            name="dataProcessingConsent"
            checked={formContext.values.dataProcessingConsent}
            onChange={(e) =>
              onChange(e, "dataProcessingConsent" as keyof ISignupForm)
            }
            label={
              <>
                I consent to the processing of my personal data as described in
                the{" "}
                <a href="/privacy" target="_blank" rel="noopener noreferrer">
                  Privacy Policy
                </a>
              </>
            }
          />
        </div>
      </div>
    </>
  );
}
