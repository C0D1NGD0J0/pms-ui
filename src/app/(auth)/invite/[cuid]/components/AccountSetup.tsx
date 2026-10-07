import React from "react";
import { Icon } from "@components/Icon";
import { IInvitationData } from "@src/interfaces";
import { AccountSetupFormValues } from "@src/validations/invitation.validations";
import {
  PROFILE_TIMEZONE_OPTIONS,
  PROFILE_LANGUAGE_OPTIONS,
} from "@utils/constants";
import {
  CustomDropdown,
  AuthIconInput,
  Checkbox,
  Button,
  Form,
} from "@components/FormElements";

interface AccountSetupProps {
  invitationData: IInvitationData;
  onBack: () => void;
  handleSubmit: (event?: React.FormEvent<HTMLFormElement>) => void;
  handleFieldChange: (
    field: keyof AccountSetupFormValues
  ) => (event: React.ChangeEvent<HTMLInputElement> | string) => void;
  handleDropdownChange: (
    value: string,
    field: keyof AccountSetupFormValues
  ) => void;
  isSubmitting: boolean;
  isValid: boolean;
  values: AccountSetupFormValues;
  errors: Record<string, React.ReactNode>;
  touched: (field: string) => boolean;
}

export const AccountSetup: React.FC<AccountSetupProps> = ({
  invitationData,
  onBack,
  handleSubmit,
  handleFieldChange,
  handleDropdownChange,
  isSubmitting,
  isValid,
  values,
  errors,
}) => {
  const isVendorTeamMember =
    invitationData.role === "vendor" && !!invitationData.linkedVendorUid;

  return (
    <Form onSubmit={handleSubmit} id="account-setup-form" autoComplete="off">
      <AuthIconInput
        label="Email Address"
        type="email"
        icon="bx-envelope"
        placeholder="Your email address"
        name="email"
        value={invitationData.inviteeEmail}
        disabled
        onChange={() => {}}
        autoComplete="email"
      />

      <AuthIconInput
        label="Password"
        type="password"
        icon="bx-lock-alt"
        placeholder="Create a password"
        name="password"
        value={values.password}
        onChange={handleFieldChange("password")}
        error={(errors.password as string) || ""}
        autoComplete="new-password"
      />

      <AuthIconInput
        label="Confirm Password"
        type="password"
        icon="bx-lock"
        placeholder="Confirm your password"
        name="confirmPassword"
        value={values.confirmPassword}
        onChange={handleFieldChange("confirmPassword")}
        error={(errors.confirmPassword as string) || ""}
        autoComplete="new-password"
      />

      <AuthIconInput
        label="Phone Number"
        type="tel"
        icon="bx-phone"
        placeholder="Enter your phone number"
        name="phoneNumber"
        value={values.phoneNumber || ""}
        onChange={handleFieldChange("phoneNumber")}
        error={(errors.phoneNumber as string) || ""}
        autoComplete="tel"
      />

      {!isVendorTeamMember && (
        <AuthIconInput
          label="Location"
          type="text"
          icon="bx-map"
          placeholder="Enter your location"
          name="location"
          value={values.location || ""}
          onChange={handleFieldChange("location")}
          error={(errors.location as string) || ""}
          autoComplete="address-level2"
        />
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <CustomDropdown
          id="timeZone"
          placeholder="Time Zone"
          value={values.timeZone}
          onChange={(value) => handleDropdownChange(value, "timeZone")}
          options={PROFILE_TIMEZONE_OPTIONS}
        />

        <CustomDropdown
          id="lang"
          placeholder="Language"
          value={values.lang}
          onChange={(value) => handleDropdownChange(value, "lang")}
          options={PROFILE_LANGUAGE_OPTIONS}
        />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <Checkbox
          id="terms-checkbox"
          name="termsAccepted"
          checked={values.termsAccepted}
          onChange={handleFieldChange("termsAccepted")}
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

      <div
        style={{
          display: "flex",
          gap: "1rem",
          justifyContent: "space-between",
        }}
      >
        <Button
          label="Back"
          className="btn btn-outline"
          onClick={onBack}
          icon={<Icon name="bx-arrow-back" />}
          disabled={isSubmitting}
        />
        <Button
          label={isSubmitting ? "Creating Account..." : "Create Account"}
          className="btn btn-primary"
          type="submit"
          icon={<Icon name="bx-user-plus" />}
          disabled={!isValid || isSubmitting}
          loading={isSubmitting}
        />
      </div>
    </Form>
  );
};
