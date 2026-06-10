"use client";

import { Icon } from "@components/Icon";
import React, { ChangeEvent } from "react";
import { UseFormReturnType } from "@mantine/form";
import { IClient } from "@interfaces/client.interface";
import { FormSection } from "@components/FormLayout/formSection";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { UpdateClientDetailsFormData } from "@src/validations/client.validations";
import { useIdentityVerification } from "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks";
import {
  FormLabel,
  FormInput,
  FormField,
  Checkbox,
  Button,
} from "@components/FormElements";

interface ProfileTabProps {
  inEditMode: boolean;
  clientInfo: IClient;
  clientForm: UseFormReturnType<UpdateClientDetailsFormData> | undefined;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  clientForm,
  clientInfo,
  inEditMode = false,
}) => {
  const form = clientForm;

  const { isSuperAdmin } = useUnifiedPermissions();
  const { identityVerification, isVerified, cuid, verificationDeadline } =
    clientInfo;
  const sessionStatus = identityVerification?.sessionStatus;
  const { verifyMutation } = useIdentityVerification(cuid);

  const daysRemaining = verificationDeadline
    ? Math.ceil(
        (new Date(verificationDeadline).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24)
      )
    : null;
  const gracePeriodExpired = daysRemaining !== null && daysRemaining <= 0;

  const cardConfig = (() => {
    if (isVerified)
      return {
        modifier: "verified",
        icon: "bx-check-shield",
        title: "Account Verified",
        statusLabel: "Verified",
        statusMod: "success",
        description: "Your identity has been successfully verified.",
        showVerifyBtn: false,
      };
    if (sessionStatus === "stripe_verified")
      return {
        modifier: "pending",
        icon: "bx-time-five",
        title: "Verification In Progress",
        statusLabel: "Pending Review",
        statusMod: "info",
        description:
          "Your identity document has been submitted and is being processed. This page will update automatically.",
        showVerifyBtn: false,
      };
    if (sessionStatus === "requires_input")
      return {
        modifier: "warning",
        icon: "bx-error-circle",
        title: "Verification Unsuccessful",
        statusLabel: "Failed",
        statusMod: "warning",
        description: "Your identity could not be verified. Please try again.",
        showVerifyBtn: true,
        verifyBtnLabel: "Retry Verification",
      };
    if (gracePeriodExpired)
      return {
        modifier: "error",
        icon: "bx-lock",
        title: "Verification Required",
        statusLabel: "Grace Period Expired",
        statusMod: "danger",
        description:
          "Your grace period has expired. Key actions are blocked until you complete identity verification.",
        showVerifyBtn: true,
        verifyBtnLabel: "Verify Identity",
      };
    return {
      modifier: "unverified",
      icon: "bx-id-card",
      title: "Verify Your Identity",
      statusLabel:
        daysRemaining !== null
          ? daysRemaining > 0
            ? `${daysRemaining} day${daysRemaining !== 1 ? "s" : ""} remaining`
            : "Grace period ends today"
          : "Not Verified",
      statusMod: daysRemaining !== null ? "warning" : "muted",
      description:
        daysRemaining !== null
          ? "Complete identity verification to avoid restrictions on creating properties, leases, or inviting users."
          : "Verify your identity to unlock all platform features.",
      showVerifyBtn: true,
      verifyBtnLabel: "Verify Identity",
    };
  })();

  if (!form) return null;

  return (
    <div className="resource-form">
      <FormSection
        title="Account Information"
        description="Basic account details and display preferences"
      >
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="cuid" label="Client ID" />
            <FormInput
              disabled
              readOnly
              id="cuid"
              name="cuid"
              value={clientInfo.cuid}
              placeholder="Client ID"
            />
          </FormField>
          <FormField
            error={{
              msg: (form.errors["displayName"] as string) || "",
              touched: form.isTouched("displayName"),
            }}
          >
            <FormLabel htmlFor="displayName" label="Display Name" />
            <FormInput
              id="displayName"
              name="displayName"
              placeholder="Enter display name"
              value={form.values.displayName}
              onChange={(e) =>
                form.setFieldValue("displayName", e.target.value)
              }
              disabled={inEditMode}
              hasError={!!form.errors.displayName}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="accountType" label="Account Type" />
            <FormInput
              id="accountType"
              name="accountType"
              placeholder="Enter account type"
              value={clientInfo.accountType.category}
              onChange={() => ""}
              disabled
              hasError={false}
            />
          </FormField>
        </div>

        <div className="form-fields checkbox-fields">
          <FormField>
            <Checkbox
              disabled
              onChange={() => {}}
              id="isEnterpriseAccount"
              label="Enterprise Account"
              name="isEnterpriseAccount"
              checked={clientInfo.accountType.category === "business"}
            />
          </FormField>
          <FormField>
            <Checkbox
              disabled
              id="isVerified"
              name="isVerified"
              label="Account Verified"
              onChange={() => {}}
              checked={(clientInfo as IClient).isVerified || false}
            />
          </FormField>
          <FormField>
            <Checkbox
              id="dataProcessingConsent"
              name="dataProcessingConsent"
              checked={form.values.dataProcessingConsent || false}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                form.setFieldValue("dataProcessingConsent", e.target.checked)
              }
              label="Data Processing Consent"
              disabled={inEditMode || form.values.dataProcessingConsent}
            />
          </FormField>
        </div>
      </FormSection>

      {isSuperAdmin && (
        <FormSection
          title="Identity Verification"
          description="Stripe-powered identity verification for KYC compliance"
        >
          <div
            className={`verification-card verification-card--${cardConfig.modifier}`}
          >
            <div className="verification-card__header">
              <i className={`bx ${cardConfig.icon}`}></i>
              <h4>{cardConfig.title}</h4>
            </div>
            <span
              className={`verification-card__status verification-card__status--${cardConfig.statusMod}`}
            >
              <Icon name="bx-radio-circle-marked" />
              {cardConfig.statusLabel}
            </span>
            <div className="verification-card__body">
              <p>{cardConfig.description}</p>
              {isVerified && identityVerification?.documentType && (
                <p className="verification-card__document">
                  Document:{" "}
                  <strong>
                    {identityVerification.documentType.replace(/_/g, " ")}
                  </strong>
                  {identityVerification.issuingCountry &&
                    ` — ${identityVerification.issuingCountry.toUpperCase()}`}
                </p>
              )}
            </div>
            {cardConfig.showVerifyBtn && (
              <div className="verification-card__actions">
                <Button
                  label={
                    verifyMutation.isPending
                      ? "Starting..."
                      : (cardConfig.verifyBtnLabel ?? "Verify Identity")
                  }
                  onClick={() => verifyMutation.mutate()}
                  className="btn-primary"
                  disabled={verifyMutation.isPending}
                  icon={<Icon name="bx-id-card" />}
                />
              </div>
            )}
          </div>
        </FormSection>
      )}
    </div>
  );
};
