"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEntitlements } from "@hooks/contexts";
import { UseFormReturnType } from "@mantine/form";
import { IClient } from "@interfaces/client.interface";
import { FormSection } from "@components/FormLayout/formSection";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { UpdateClientDetailsFormData } from "@src/validations/client.validations";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
} from "@components/FormElements";
import { useIdentityVerification } from "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks";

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
  const router = useRouter();
  const tBank = useTranslations("accountVerification.bankAccount");
  // Paystack accounts have no identity check: adding the payout bank account verifies them
  const isBankAccountVerification =
    useEntitlements().verification?.method === "bank_account" ||
    sessionStatus === "bank_account_verified";

  const daysRemaining = verificationDeadline
    ? Math.ceil(
        (new Date(verificationDeadline).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24)
      )
    : null;
  const gracePeriodExpired = daysRemaining !== null && daysRemaining <= 0;

  const cardConfig = (() => {
    if (isVerified && isBankAccountVerification)
      return {
        modifier: "verified",
        icon: "bx-check-shield",
        title: "Account Verified",
        statusLabel: "Verified",
        statusMod: "success",
        description: tBank("verifiedDescription"),
        showVerifyBtn: false,
      };
    if (isBankAccountVerification)
      return {
        modifier: gracePeriodExpired ? "error" : "unverified",
        icon: "bx-building-house",
        title: tBank("title"),
        statusLabel: gracePeriodExpired
          ? "Grace Period Expired"
          : "Not Verified",
        statusMod: gracePeriodExpired ? "danger" : "warning",
        description: gracePeriodExpired
          ? tBank("expired")
          : tBank("cardDescription"),
        showVerifyBtn: true,
        verifyBtnLabel: tBank("action"),
      };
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
        modifier: "error",
        icon: "bx-error-circle",
        title: "Verification Unsuccessful",
        statusLabel: "Failed",
        statusMod: "danger",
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

        <div className="form-fields account-status-indicators">
          {clientInfo.accountType.category === "business" && (
            <span className="status-badge status-badge-active">
              <Icon name="bx-buildings" /> Enterprise Account
            </span>
          )}
          <span
            className={`status-badge ${(clientInfo as IClient).isVerified ? "status-badge-active" : "status-badge-inactive"}`}
          >
            <Icon
              name={
                (clientInfo as IClient).isVerified
                  ? "bx-check-shield"
                  : "bx-shield-x"
              }
            />
            {(clientInfo as IClient).isVerified
              ? "Account Verified"
              : "Not Verified"}
          </span>
          <span
            className={`status-badge ${form.values.dataProcessingConsent ? "status-badge-active" : "status-badge-error"}`}
          >
            <Icon
              name={
                form.values.dataProcessingConsent
                  ? "bx-check-circle"
                  : "bx-x-circle"
              }
            />
            Data Processing Consent
          </span>
        </div>
      </FormSection>

      {isSuperAdmin && (
        <FormSection
          title={
            isBankAccountVerification
              ? tBank("sectionTitle")
              : "Identity Verification"
          }
          description={
            isBankAccountVerification
              ? tBank("sectionDescription")
              : "Identity verification for KYC compliance"
          }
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
                  onClick={() =>
                    isBankAccountVerification
                      ? router.push(
                          `/client/${cuid}/account_settings?activeTab=payment`
                        )
                      : verifyMutation.mutate()
                  }
                  className="btn-primary"
                  disabled={verifyMutation.isPending}
                  icon={
                    <Icon
                      name={
                        isBankAccountVerification
                          ? "bx-building-house"
                          : "bx-id-card"
                      }
                    />
                  }
                />
              </div>
            )}
          </div>
        </FormSection>
      )}
    </div>
  );
};
