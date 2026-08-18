"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { obfuscate } from "@utils/helpers";
import { Loading } from "@components/Loading";
import { clientService } from "@services/client";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useNotification } from "@hooks/useNotification";
import { ButtonSpinner } from "@components/ButtonSpinner";
import { ExpandableCard } from "@components/ExpandableCard";
import { FormSection } from "@components/FormLayout/formSection";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { CURRENT_USER_QUERY_KEY, CLIENT_QUERY_KEYS } from "@src/utils";
import { toIsoCountryCode, useGeolocation } from "@hooks/useGeolocation";
import { FormInput, Button, Select, Toggle } from "@components/FormElements";

import { usePaymentSetup } from "../../hooks/usePaymentSetup";
import { useGetClientDetails } from "../../hooks/useGetClientDetails";

interface PaymentTabProps {
  cuid: string;
}

export const PaymentTab: React.FC<PaymentTabProps> = ({ cuid }) => {
  const { user } = useCurrentUser();
  const { isSuperAdmin } = useUnifiedPermissions();
  const { detectLocation, isDetecting, error: geoError } = useGeolocation();
  const {
    handleEnablePayments,
    handleCompleteKYC,
    handleUpdateAccount,
    handleViewDashboard,
    isLoading,
    isUpdating,
    isViewingDashboard,
  } = usePaymentSetup(cuid);
  const { openNotification } = useNotification();
  const queryClient = useQueryClient();
  const [country, setCountry] = useState("US");
  const [countryCode, setCountryCode] = useState("US");
  const [confirmingLocation, setConfirmingLocation] = useState(false);

  const currentPayoutMode = user?.client?.vendorPayoutMode || "platform_hold";
  const [payoutMode, setPayoutMode] = useState(currentPayoutMode);

  const payoutModeMutation = useMutation({
    mutationFn: (mode: "express" | "platform_hold") =>
      clientService.updateClient(
        cuid,
        { settings: { vendorPayoutMode: mode } },
        "update-vendor-payout-mode"
      ),
    onSuccess: () => {
      openNotification("success", "Saved", "Vendor payout mode updated");
      queryClient.invalidateQueries({
        queryKey: CLIENT_QUERY_KEYS.getClientBycuid(cuid),
      });
      queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update payout mode";
      openNotification("error", "Update Failed", msg);
      setPayoutMode(currentPayoutMode);
    },
  });

  const { data: clientDetails } = useGetClientDetails(cuid);

  const depositRefundApprovalMutation = useMutation({
    mutationFn: (val: boolean) =>
      clientService.updatePaymentSettings(cuid, {
        requireDepositRefundApproval: val,
      }),
    onSuccess: () => {
      openNotification(
        "success",
        "Saved",
        "Deposit refund approval setting updated"
      );
      queryClient.invalidateQueries({
        queryKey: CLIENT_QUERY_KEYS.getClientBycuid(cuid),
      });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update deposit refund approval setting";
      openNotification("error", "Update Failed", msg);
    },
  });

  if (!isSuperAdmin) {
    return (
      <div className="resource-form">
        <FormSection
          title="Payment Processing"
          description="Setup online rent collection for your properties"
        >
          <div className="detail-empty-state">
            <Icon
              name="bx-lock-alt"
              size="3rem"
              style={{ marginBottom: "1rem" }}
            />
            <h3>Access Restricted</h3>
            <p>Only account owners can manage payment processing setup.</p>
          </div>
        </FormSection>
      </div>
    );
  }

  const paymentProcessor = user?.paymentProcessor;
  const hasPaymentProcessor = paymentProcessor?.isSetup || false;
  const chargesEnabled = paymentProcessor?.chargesEnabled || false;
  const payoutsEnabled = paymentProcessor?.payoutsEnabled || false;
  const needsOnboarding = paymentProcessor?.needsOnboarding || false;

  if (!hasPaymentProcessor) {
    return (
      <div className="resource-form">
        <FormSection
          title="Payment Processing"
          description="Setup automated rent collection from your tenants"
        >
          <div className="cards-grid cards-grid--2">
            <div className="section">
              <h5 className="section__title">PAYMENT SETUP</h5>
              <ExpandableCard collapsedHeight={180}>
                <div className="settings-card">
                  <div
                    className="settings-card__body"
                    style={{ textAlign: "center" }}
                  >
                    <div
                      className="settings-card__icon settings-card__icon--primary"
                      style={{
                        width: "80px",
                        height: "80px",
                        margin: "0 auto 1.5rem",
                        borderRadius: "50%",
                      }}
                    >
                      <Icon name="bx-credit-card" size="2.5rem" />
                    </div>

                    <h3
                      className="settings-card__title"
                      style={{ marginBottom: "0.75rem", textAlign: "center" }}
                    >
                      Enable Online Payments
                    </h3>

                    <p
                      className="settings-card__subtitle"
                      style={{ marginBottom: "1.5rem", lineHeight: "1.6" }}
                    >
                      Connect your payment account to start collecting rent
                      automatically
                    </p>

                    {confirmingLocation ? (
                      <>
                        <div
                          style={{ marginBottom: "1.25rem", textAlign: "left" }}
                        >
                          <label
                            style={{
                              fontSize: "0.85rem",
                              fontWeight: 600,
                              display: "block",
                              marginBottom: "0.4rem",
                            }}
                          >
                            Confirm your country
                          </label>
                          {geoError ? (
                            <p
                              style={{
                                fontSize: "0.8rem",
                                color: "var(--color-warning, #d97706)",
                                marginBottom: "0.5rem",
                              }}
                            >
                              {geoError} Enter your country code below.
                            </p>
                          ) : country ? (
                            <p
                              style={{
                                fontSize: "0.8rem",
                                color: "var(--text-muted)",
                                marginBottom: "0.5rem",
                              }}
                            >
                              Detected: {country}
                            </p>
                          ) : null}
                          <div
                            style={{
                              display: "flex",
                              gap: "0.5rem",
                              alignItems: "center",
                            }}
                          >
                            <div style={{ maxWidth: "80px" }}>
                              <FormInput
                                name="countryCode"
                                value={countryCode}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const converted = toIsoCountryCode(raw);
                                  setCountryCode(
                                    converted || raw.toUpperCase().slice(0, 2)
                                  );
                                }}
                                placeholder="e.g. CA"
                              />
                            </div>
                            <span
                              style={{
                                fontSize: "0.8rem",
                                color: "var(--text-muted)",
                              }}
                            >
                              2-letter ISO code
                            </span>
                            <Button
                              label=""
                              title="Re-detect my location"
                              className="btn-outline"
                              onClick={async () => {
                                const result = await detectLocation();
                                if (result.location)
                                  setCountry(result.location);
                                if (result.countryCode)
                                  setCountryCode(result.countryCode);
                              }}
                              disabled={isDetecting}
                              loading={isDetecting}
                              icon={<Icon name="bx-current-location" />}
                            />
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <Button
                            label={
                              isLoading ? "Setting up..." : "Confirm & Enable"
                            }
                            className="btn-primary btn-full"
                            onClick={() =>
                              handleEnablePayments(
                                user?.email || "",
                                countryCode
                              )
                            }
                            disabled={isLoading || countryCode.length !== 2}
                            loading={isLoading}
                            icon={<Icon name="bx-check" />}
                          />
                          <Button
                            label="Cancel"
                            className="btn-outline"
                            onClick={() => setConfirmingLocation(false)}
                            disabled={isLoading}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <Button
                          label={
                            isDetecting
                              ? "Detecting location..."
                              : "Enable Online Payments"
                          }
                          className="btn-primary btn-full"
                          onClick={async () => {
                            const result = await detectLocation();
                            if (result.location) setCountry(result.location);
                            if (result.countryCode)
                              setCountryCode(result.countryCode);
                            setConfirmingLocation(true);
                          }}
                          disabled={isDetecting}
                          loading={isDetecting}
                          icon={<Icon name="bx-rocket" />}
                        />

                        <p
                          style={{
                            marginTop: "1rem",
                            fontSize: "0.85rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          Takes 2-3 minutes to complete
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </ExpandableCard>
            </div>

            <div className="section">
              <h5 className="section__title">BENEFITS</h5>
              <ExpandableCard collapsedHeight={180}>
                <div className="settings-card">
                  <div className="settings-card__body">
                    <ul className="feature-list">
                      <li>
                        <Icon name="bx-check-circle" />
                        <span>Automatic rent collection on due dates</span>
                      </li>
                      <li>
                        <Icon name="bx-check-circle" />
                        <span>Secure payment processing</span>
                      </li>
                      <li>
                        <Icon name="bx-check-circle" />
                        <span>Direct deposits to your bank account</span>
                      </li>
                      <li>
                        <Icon name="bx-check-circle" />
                        <span>Payment history and reporting</span>
                      </li>
                      <li>
                        <Icon name="bx-check-circle" />
                        <span>Late fee automation</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </ExpandableCard>
            </div>
          </div>
        </FormSection>
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div className="resource-form">
        <FormSection
          title="Payment Processing"
          description="Complete verification to start accepting payments"
        >
          <div className="cards-grid cards-grid--2">
            <div className="section">
              <h5 className="section__title">VERIFICATION STATUS</h5>
              <ExpandableCard collapsedHeight={150}>
                <div className="settings-card">
                  <div
                    className="settings-card__body"
                    style={{ textAlign: "center" }}
                  >
                    <Icon
                      name="bx-shield-quarter"
                      size="3rem"
                      color="var(--warning-color)"
                      style={{ marginBottom: "1rem" }}
                    />

                    <h4 style={{ marginBottom: "0.5rem" }}>
                      Verification Required
                    </h4>

                    <p
                      style={{
                        marginBottom: "1.5rem",
                        color: "var(--text-muted)",
                        lineHeight: "1.6",
                      }}
                    >
                      Complete account verification to activate payment
                      processing
                    </p>

                    <Button
                      label={isLoading ? "Loading..." : "Complete Verification"}
                      className="btn-primary btn-full"
                      onClick={handleCompleteKYC}
                      disabled={isLoading}
                      loading={isLoading}
                      icon={<Icon name="bx-check-shield" />}
                    />

                    <p
                      style={{
                        marginTop: "1rem",
                        fontSize: "0.85rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      Secure verification process
                    </p>
                  </div>
                </div>
              </ExpandableCard>
            </div>

            <div className="section">
              <h5 className="section__title">REQUIRED INFORMATION</h5>
              <ExpandableCard collapsedHeight={150}>
                <div className="settings-card">
                  <div className="settings-card__body">
                    <ul className="feature-list">
                      <li>
                        <Icon name="bx-buildings" />
                        <span>Business information</span>
                      </li>
                      <li>
                        <Icon name="bx-id-card" />
                        <span>Tax ID (EIN or SSN)</span>
                      </li>
                      <li>
                        <Icon name="bx-money" />
                        <span>Bank account details</span>
                      </li>
                      <li>
                        <Icon name="bx-user-check" />
                        <span>Personal identification</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </ExpandableCard>
            </div>
          </div>
        </FormSection>
      </div>
    );
  }

  if (chargesEnabled) {
    const onboardedAt = paymentProcessor?.onboardedAt;
    const accountId = paymentProcessor?.accountId
      ? obfuscate(paymentProcessor.accountId, 4)
      : undefined;

    return (
      <div className="resource-form">
        <FormSection
          title="Payment Processing"
          description="Your payment account is active and ready"
        >
          {/* Hero — plan-hero with green gradient override */}
          <div
            className="plan-hero"
            style={{
              background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
            }}
          >
            <div className="plan-hero__icon">
              <Icon name="bx-check-shield" />
            </div>
            <div className="plan-hero__info">
              <h2>Payment Processing Active</h2>
              <p>Your account is verified and ready to collect rent online</p>
            </div>
            <div className="plan-hero__actions">
              <span className="status-badge active">LIVE</span>
            </div>
          </div>

          {/* Account details + Capabilities */}
          <div className="cards-grid cards-grid--2">
            {/* Account info */}
            <div className="section">
              <h5 className="section__title">ACCOUNT DETAILS</h5>
              <div className="settings-card">
                <div className="settings-card__body">
                  <div className="kv-row">
                    <span className="label">Payout Account ID</span>
                    <span
                      className="value"
                      style={{ fontFamily: "monospace", fontSize: "0.95rem" }}
                    >
                      {accountId ?? "—"}
                    </span>
                  </div>

                  {onboardedAt && (
                    <div className="kv-row">
                      <span className="label">Verified On</span>
                      <span className="value">
                        {new Date(onboardedAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Capabilities */}
            <div className="section">
              <h5 className="section__title">CAPABILITIES</h5>
              <div className="settings-card">
                <div className="settings-card__body">
                  <ul className="feature-list">
                    <li>
                      <Icon name="bx-check-shield" />
                      <span>KYC Verified</span>
                      <span
                        className="status-badge active"
                        style={{ marginLeft: "auto" }}
                      >
                        Active
                      </span>
                    </li>
                    <li>
                      <Icon name="bx-credit-card" />
                      <span>Charges Enabled</span>
                      <span
                        className="status-badge active"
                        style={{ marginLeft: "auto" }}
                      >
                        Active
                      </span>
                    </li>
                    <li className={!payoutsEnabled ? "off" : undefined}>
                      <Icon
                        name="bx-transfer"
                        style={
                          !payoutsEnabled
                            ? { color: "var(--warning-color)" }
                            : undefined
                        }
                      />
                      <span
                        style={
                          !payoutsEnabled
                            ? {
                                textDecoration: "none",
                                color: "inherit",
                                opacity: 1,
                              }
                            : undefined
                        }
                      >
                        {payoutsEnabled ? "Payouts Enabled" : "Payouts Pending"}
                      </span>
                      <span
                        className={`status-badge ${payoutsEnabled ? "active" : "warning"}`}
                        style={{ marginLeft: "auto" }}
                      >
                        {payoutsEnabled ? "Active" : "Pending"}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="section">
            <h5 className="section__title">MANAGE ACCOUNT</h5>
            <div className="settings-card">
              <div className="settings-card__body">
                <div
                  style={{
                    display: "flex",
                    gap: "1rem",
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  <Button
                    label="View Payment Dashboard"
                    className="btn-primary"
                    onClick={handleViewDashboard}
                    disabled={isViewingDashboard || isUpdating}
                    loading={isViewingDashboard}
                    icon={<Icon name="bx-line-chart" />}
                  />
                  <Button
                    label="Update Account"
                    className="btn-outline"
                    onClick={handleUpdateAccount}
                    disabled={isUpdating || isViewingDashboard}
                    loading={isUpdating}
                    icon={<Icon name="bx-edit-alt" />}
                  />
                  <p
                    style={{
                      flex: 1,
                      minWidth: "180px",
                      margin: 0,
                      fontSize: "var(--fs-base)",
                      color: "var(--text-muted)",
                    }}
                  >
                    Access your payment dashboard to manage payouts, view
                    transactions, and update bank details.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Deposit Refund Approval */}
          <div className="section">
            <h5 className="section__title">DEPOSIT REFUND APPROVAL</h5>
            <div className="settings-card">
              <div className="settings-card__body">
                <div className="toggle-container">
                  <div className="toggle-label">
                    <h4>Require deposit refund approval</h4>
                    <p>
                      When enabled, deposit refunds are staged as &apos;Pending
                      Refund&apos; and must be manually released by a manager or
                      admin before funds are sent.
                    </p>
                  </div>
                  <Toggle
                    name="requireDepositRefundApproval"
                    initialState={
                      clientDetails?.settings?.requireDepositRefundApproval ??
                      false
                    }
                    onChange={(val) =>
                      depositRefundApprovalMutation.mutate(val)
                    }
                    disabled={depositRefundApprovalMutation.isPending}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Vendor Payout Configuration */}
          <div className="section">
            <h5 className="section__title">VENDOR PAYOUT CONFIGURATION</h5>
            <div className="settings-card">
              <div className="settings-card__body">
                <div style={{ marginBottom: "1rem" }}>
                  <p
                    style={{
                      color: "var(--text-muted)",
                      fontSize: "0.9rem",
                      margin: "0 0 1rem",
                    }}
                  >
                    Choose how vendors receive payments for completed work.
                  </p>
                  <Select
                    id="vendorPayoutMode"
                    name="vendorPayoutMode"
                    value={payoutMode}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                      const newMode = e.target.value as
                        | "express"
                        | "platform_hold";
                      setPayoutMode(newMode);
                      payoutModeMutation.mutate(newMode);
                    }}
                    disabled={payoutModeMutation.isPending}
                    options={[
                      {
                        value: "platform_hold",
                        label:
                          "Platform Hold — You collect and distribute manually",
                      },
                      {
                        value: "express",
                        label:
                          "Express — Vendors have their own payout accounts",
                      },
                    ]}
                  />
                  {payoutModeMutation.isPending && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        marginTop: "0.5rem",
                      }}
                    >
                      <ButtonSpinner size="sm" />
                      <span
                        style={{
                          fontSize: "0.85rem",
                          color: "var(--text-muted)",
                        }}
                      >
                        Saving...
                      </span>
                    </div>
                  )}
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: "0.75rem",
                    alignItems: "flex-start",
                  }}
                >
                  <Icon
                    name="bx-info-circle"
                    style={{
                      color: "var(--text-muted)",
                      flexShrink: 0,
                      marginTop: "2px",
                    }}
                  />
                  <p
                    style={{
                      color: "var(--text-muted)",
                      fontSize: "0.85rem",
                      margin: 0,
                      lineHeight: 1.5,
                    }}
                  >
                    {payoutMode === "express"
                      ? "Vendors will be prompted to set up their own Stripe accounts during onboarding. Payments go directly to their accounts."
                      : "All payments are collected into your account. You manage vendor payouts outside the platform."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </FormSection>
      </div>
    );
  }

  return (
    <div className="resource-form">
      <FormSection
        title="Payment Processing"
        description="Loading payment status..."
      >
        <Loading description="Loading payment information..." />
      </FormSection>
    </div>
  );
};
