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
  const tId = useTranslations("accountVerification.identity");
  const tReasons = useTranslations("accountVerification.identity.reasons");
  const lastError = identityVerification?.lastError;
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
        title: tId("verifiedTitle"),
        statusLabel: tId("verified"),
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
          ? tId("graceExpired")
          : tId("notVerified"),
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
        title: tId("verifiedTitle"),
        statusLabel: tId("verified"),
        statusMod: "success",
        description: tId("verifiedDescription"),
        showVerifyBtn: false,
      };
    // The document is in and Stripe is checking it (the async flow takes minutes)
    if (sessionStatus === "processing" || sessionStatus === "stripe_verified")
      return {
        modifier: "pending",
        icon: "bx-time-five",
        title: tId("pendingTitle"),
        statusLabel: tId("pendingStatus"),
        statusMod: "info",
        description: tId("pendingDescription"),
        showVerifyBtn: false,
      };
    if (sessionStatus === "requires_input")
      return {
        modifier: "error",
        icon: "bx-error-circle",
        title: tId("failedTitle"),
        statusLabel: tId("failedStatus"),
        statusMod: "danger",
        description: tReasons(
          lastError && tReasons.has(lastError) ? lastError : "default"
        ),
        showVerifyBtn: true,
        verifyBtnLabel: tId("retry"),
      };
    // Sent to Stripe but no ID submitted yet: not a failure
    if (sessionStatus === "created" && !gracePeriodExpired)
      return {
        modifier: "unverified",
        icon: "bx-id-card",
        title: tId("startedTitle"),
        statusLabel: tId("startedStatus"),
        statusMod: "warning",
        description: tId("startedDescription"),
        showVerifyBtn: true,
        verifyBtnLabel: tId("continue"),
      };
    if (gracePeriodExpired)
      return {
        modifier: "error",
        icon: "bx-lock",
        title: tId("requiredTitle"),
        statusLabel: tId("graceExpired"),
        statusMod: "danger",
        description: tId("requiredDescription"),
        showVerifyBtn: true,
        verifyBtnLabel: tId("verify"),
      };
    return {
      modifier: "unverified",
      icon: "bx-id-card",
      title: tId("verifyTitle"),
      statusLabel:
        daysRemaining !== null
          ? daysRemaining > 0
            ? tId("daysRemaining", { days: daysRemaining })
            : tId("graceEndsToday")
          : tId("notVerified"),
      statusMod: daysRemaining !== null ? "warning" : "muted",
      description:
        daysRemaining !== null
          ? tId("verifyDescriptionGrace")
          : tId("verifyDescription"),
      showVerifyBtn: true,
      verifyBtnLabel: tId("verify"),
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
              ? tId("verifiedTitle")
              : tId("notVerified")}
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
              : tId("sectionTitle")
          }
          description={
            isBankAccountVerification
              ? tBank("sectionDescription")
              : tId("sectionDescription")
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
                  {tId("document")}{" "}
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
                      ? tId("starting")
                      : (cardConfig.verifyBtnLabel ?? tId("verify"))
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
