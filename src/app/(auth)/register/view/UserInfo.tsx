"use client";
import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { useGeolocation } from "@hooks/useGeolocation";
import { useNotification } from "@hooks/useNotification";
import { ISignupForm } from "@interfaces/auth.interface";
import {
  LocationAutocomplete,
  FieldActionButton,
  AuthIconInput,
  Checkbox,
} from "@components/FormElements";

export default function UserInfo({
  formContext,
  onChange,
  onChangePlan,
  selectedPlan,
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
}) {
  const { detectLocation, isDetecting } = useGeolocation();
  const { message } = useNotification();

  const handleDetectLocation = async () => {
    const result = await detectLocation();
    if (result.location) {
      onChange(result.location, "location");
    } else {
      message.error("Could not detect location. Please enter manually.");
    }
  };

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
        label="Phone Number"
        type="tel"
        icon="bx-phone"
        placeholder="Enter phone number"
        name="phoneNumber"
        value={formContext.values.phoneNumber}
        onChange={onChange}
        error={formContext.errors.phoneNumber as string}
        autoComplete="tel"
      />

      <div className="auth-field-with-action">
        <LocationAutocomplete
          label="Location"
          icon="bx-map"
          placeholder="City, State"
          name="location"
          value={formContext.values.location}
          onChange={(val, field) => onChange(val, field as keyof ISignupForm)}
          error={formContext.errors.location as string}
        />
        <FieldActionButton
          onClick={handleDetectLocation}
          disabled={isDetecting}
          icon={isDetecting ? "bx-loader bx-spin" : "bx-current-location"}
          label={isDetecting ? "Detecting..." : "Detect"}
        />
      </div>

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
          {formContext.errors.termsAccepted && (
            <p className="form-field-error">
              {formContext.errors.termsAccepted}
            </p>
          )}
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
          {formContext.errors.dataProcessingConsent && (
            <p className="form-field-error">
              {formContext.errors.dataProcessingConsent}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
