import Link from "next/link";
import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { Banner } from "@components/Banner";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { authService } from "@services/auth";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { getApiErrorMessage } from "@utils/helpers";
import { bankSetupFlag } from "@utils/bankSetupFlag";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import { DashboardHero } from "@components/DashboardHero";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type { PaymentMethodData } from "@interfaces/payment.interface";
import type { FacilityBalanceStatus } from "@interfaces/facility.interface";
import { LEASE_STATUS_BADGE_MAP as STATUS_BADGE_MAP } from "@utils/statusMaps";
import type {
  RenewalRequest,
  VacateRequest,
} from "@interfaces/offboarding.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  LeaseFinancialSummary,
  PaymentMethodEnum,
  LeaseListItem,
} from "@interfaces/lease.interface";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentListItem,
} from "@interfaces/payment.interface";

import { PayConfirmModal } from "../../payments/components/PayConfirmModal";

interface TenantDashboardViewProps {
  isLoading: boolean;
  firstName: string;
  cuid: string;
  uid: string;
  activeLease: LeaseListItem | undefined;
  mostRecentExpiredLease: LeaseListItem | undefined;
  totalMonthlyRent: number;
  financialSummary: LeaseFinancialSummary | null;
  firstActionablePayment: PaymentListItem | null | undefined;
  paymentMethod: PaymentMethodData | null;
  confirmPayment: PaymentListItem | null;
  setConfirmPayment: (p: PaymentListItem | null) => void;
  isPayingFirst: boolean;
  isDashboardRedirecting: boolean;
  handleDashboardPayNow: () => void;
  handleDashboardConfirmPay: () => void;
  handleDashboardPayWithCard: () => void;
  actionablePaymentBannerType: "error" | "warning";
  showUpcomingBanner: boolean;
  nextDueDate: Date | null;
  metrics:
    | {
        totalRentPaid?: number;
        onTimePaymentRate?: number;
        averagePaymentDelay?: number;
        totalMaintenanceRequests?: number;
      }
    | undefined;
  vacateRequest: VacateRequest | null;
  renewalRequest: RenewalRequest | null;
  autoRenew: boolean;
  renewalTermMonths: number | null;
  facilityStatus: FacilityBalanceStatus | null;
  hasServiceRequests: boolean;
  hasInspections: boolean;
}

export function TenantDashboardView({
  isLoading,
  firstName,
  cuid,
  uid,
  activeLease,
  mostRecentExpiredLease,
  totalMonthlyRent,
  financialSummary,
  firstActionablePayment,
  paymentMethod,
  confirmPayment,
  setConfirmPayment,
  isPayingFirst,
  isDashboardRedirecting,
  handleDashboardPayNow,
  handleDashboardConfirmPay,
  handleDashboardPayWithCard,
  actionablePaymentBannerType,
  showUpcomingBanner,
  nextDueDate,
  metrics,
  vacateRequest,
  renewalRequest,
  autoRenew,
  renewalTermMonths,
  facilityStatus,
  hasServiceRequests,
  hasInspections,
}: TenantDashboardViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { openNotification } = useNotification();
  const { isPendingDeactivation } = useUnifiedPermissions();
  const t = useTranslations("tenantPortal.dashboard");
  const tFacility = useTranslations("facility");
  const onlinePaymentsEnabled =
    user?.client?.tenantFeatures?.onlinePayments ?? true;
  const userUid = user?.uid ?? "";
  const [bankBannerVisible, setBankBannerVisible] = useState(
    () => !!userUid && bankSetupFlag.isSet(userUid)
  );

  // Paystack has no bank to link: the first card payment saves the card for autopay
  const isPaystack = paymentMethod?.provider === "paystack";
  const savedCardLast4 = paymentMethod?.card?.last4;
  const showBankBanner =
    onlinePaymentsEnabled && bankBannerVisible && !isPaystack;

  const handleSetupPayment = async () => {
    try {
      const successUrl = `${window.location.origin}/tenants/${cuid}/${uid}/dashboard?payment_setup=complete`;
      const cancelUrl = `${window.location.origin}/tenants/${cuid}/${uid}/dashboard`;
      const result = await authService.setupPaymentIntent(
        cuid,
        successUrl,
        cancelUrl
      );
      if (result?.url) {
        if (userUid) bankSetupFlag.clear(userUid);
        window.location.href = result.url;
      } else {
        router.push(`/tenants/${cuid}/${uid}/payments`);
      }
    } catch (error: any) {
      openNotification(
        "error",
        "Payment Setup Failed",
        getApiErrorMessage(error, "Failed to set up payment. Please try again.")
      );
    }
  };

  if (isLoading) {
    return <Loading description={t("loading")} size="regular" />;
  }

  const isInGracePeriod = activeLease?.isInGracePeriod ?? false;
  const gracePeriodDaysRemaining =
    (activeLease as any)?.expiryGracePeriodDaysRemaining ?? 0;

  const badge = activeLease
    ? isInGracePeriod
      ? { status: "warning" as const, label: "Grace Period" }
      : (STATUS_BADGE_MAP[activeLease.status] ?? {
          status: "inactive" as const,
          label: activeLease.status,
        })
    : null;

  const heroSubtitle =
    activeLease?.propertyAddress ||
    activeLease?.propertyName ||
    "Here's a summary of your tenancy";

  return (
    <div className="page tenant-portal-dashboard">
      <div className="page-content">
        <DashboardHero name={firstName} subtitle={heroSubtitle} />

        {(facilityStatus === "low" || facilityStatus === "owing") && (
          <Banner
            type={facilityStatus === "owing" ? "error" : "warning"}
            icon="bx-wallet"
            title={
              facilityStatus === "owing"
                ? tFacility("tenant.owingTitle")
                : tFacility("tenant.lowTitle")
            }
            description={tFacility("tenant.topUpHint")}
            actions={[
              {
                label: tFacility("tenant.viewWallet"),
                onClick: () => router.push(`/tenants/${cuid}/${uid}/facility`),
                variant: "primary",
              },
            ]}
          />
        )}

        {vacateRequest?.status === "approved" && activeLease && (
          <Banner
            type="success"
            icon="bx-check-circle"
            title="Move-Out Confirmed"
            description={`Your move-out from ${activeLease.propertyName ?? activeLease.propertyAddress ?? "your unit"} is confirmed for ${formatDate(vacateRequest.decision?.adjustedMoveOutDate || vacateRequest.requestedMoveOutDate, { displayFormat: "shortMonth" })}.`}
            actions={[
              {
                label: "View Details",
                onClick: () =>
                  router.push(
                    `/tenants/${cuid}/${uid}/lease/${activeLease.luid}`
                  ),
                variant: "primary",
              },
            ]}
          />
        )}

        {vacateRequest?.status === "pending" && activeLease && (
          <Banner
            type="warning"
            icon="bx-log-out"
            title="Vacate Request Pending"
            description={`Your request to vacate by ${formatDate(vacateRequest.requestedMoveOutDate, { displayFormat: "shortMonth" })} is under review.`}
            actions={[
              {
                label: "View Details",
                onClick: () =>
                  router.push(
                    `/tenants/${cuid}/${uid}/lease/${activeLease.luid}`
                  ),
                variant: "primary",
              },
            ]}
          />
        )}

        {showBankBanner && !isPendingDeactivation && (
          <div className="bank-setup-banner">
            <div className="bank-setup-banner__left">
              <Icon name="bx-bank" className="bank-setup-banner__icon" />
              <span className="bank-setup-banner__text">
                {t("setupBankAccount")}
              </span>
            </div>
            <div className="bank-setup-banner__actions">
              <Button
                variant="plain"
                type="button"
                className="bank-setup-banner__cta"
                onClick={handleSetupPayment}
              >
                {t("setUpNow")}
              </Button>
              <Button
                variant="plain"
                type="button"
                className="bank-setup-banner__dismiss"
                aria-label="Dismiss"
                onClick={() => {
                  if (userUid) bankSetupFlag.clear(userUid);
                  setBankBannerVisible(false);
                }}
              >
                <Icon name="bx-x" />
              </Button>
            </div>
          </div>
        )}

        <CardGrid cols={4}>
          <Card
            label={t("totalRentPaid")}
            value={formatCurrency(
              metrics?.totalRentPaid || 0,
              activeLease?.currency
            )}
            color={(metrics?.totalRentPaid ?? 0) > 0 ? "success" : "primary"}
            icon={<Icon name="bx-dollar-circle" />}
            trend={{ value: t("allTime"), direction: "up" }}
            tooltip="Total amount paid across all rent payments on this tenancy."
          />
          <Card
            label={t("onTimeRate")}
            value={`${metrics?.onTimePaymentRate || 0}%`}
            color={
              (metrics?.onTimePaymentRate ?? 0) >= 90
                ? "success"
                : (metrics?.onTimePaymentRate ?? 0) >= 60
                  ? "warning"
                  : "danger"
            }
            icon={<Icon name="bx-check-circle" />}
            trend={{ value: "Payment reliability", direction: "neutral" }}
            tooltip="Percentage of past payments made on or before the due date."
          />
          <Card
            label={t("avgPaymentDelay")}
            value={t("days", { count: metrics?.averagePaymentDelay || 0 })}
            color={
              (metrics?.averagePaymentDelay ?? 0) === 0
                ? "success"
                : (metrics?.averagePaymentDelay ?? 0) <= 3
                  ? "warning"
                  : "danger"
            }
            icon={<Icon name="bx-time" />}
            trend={{ value: "Average delay", direction: "neutral" }}
            tooltip="Average number of days payments were made after their due date, including any currently overdue payments."
          />
          {hasServiceRequests && (
            <Card
              label={t("maintenanceRequests")}
              value={metrics?.totalMaintenanceRequests ?? 0}
              color={
                (metrics?.totalMaintenanceRequests ?? 0) === 0
                  ? "success"
                  : (metrics?.totalMaintenanceRequests ?? 0) <= 3
                    ? "warning"
                    : "danger"
              }
              icon={<Icon name="bx-wrench" />}
              trend={{ value: t("allTime"), direction: "neutral" }}
              tooltip="Total number of maintenance and service requests submitted for this tenancy."
            />
          )}
        </CardGrid>

        <div
          className={`btn-group gap-sm${!activeLease ? " btn-group--compact" : ""}`}
        >
          {hasServiceRequests &&
            !isPendingDeactivation &&
            !isInGracePeriod &&
            activeLease && (
              <Button
                label={t("newServiceRequest")}
                icon={<Icon name="bx-wrench" />}
                className="btn-success"
                onClick={() =>
                  router.push(`/tenants/${cuid}/${uid}/service-requests/new`)
                }
              />
            )}
          {hasInspections && (
            <Button
              label={t("viewInspections")}
              icon={<Icon name="bx-search-alt" />}
              className="btn-warning"
              onClick={() => router.push(`/tenants/${cuid}/${uid}/inspections`)}
            />
          )}
          {!isPendingDeactivation &&
            !autoRenew &&
            !vacateRequest &&
            !renewalRequest &&
            activeLease &&
            (activeLease.isExpiringSoon || isInGracePeriod) && (
              <Button
                label="Request Renewal"
                icon={<Icon name="bx-refresh" />}
                className="btn-outline"
                onClick={() =>
                  router.push(
                    `/tenants/${cuid}/${uid}/lease/${activeLease.luid}`
                  )
                }
              />
            )}
        </div>

        {showUpcomingBanner &&
          nextDueDate &&
          activeLease &&
          !isPendingDeactivation && (
            <Banner
              type="warning"
              icon="bx-calendar-event"
              title={t("upcomingRent")}
              description={
                <>
                  Your monthly rent of{" "}
                  <strong>
                    {formatCurrency(totalMonthlyRent, activeLease.currency)}
                  </strong>{" "}
                  is due on{" "}
                  {formatDate(nextDueDate.toISOString(), {
                    displayFormat: "shortMonth",
                  })}
                  . The actual charge may include additional fees.
                  {activeLease.acceptedPaymentMethod ===
                  PaymentMethodEnum.AUTO_DEBIT
                    ? isPaystack
                      ? paymentMethod?.hasPaymentMethod
                        ? ` ${t("savedCardCharged", { last4: savedCardLast4 ?? "" })}`
                        : ` ${t("payByCardForAutopay")}`
                      : paymentMethod?.hasPaymentMethod
                        ? ` Your linked account (••••${paymentMethod.last4}) will be charged automatically.`
                        : " Set up your bank account to enable autopay."
                    : " Please arrange payment with your property manager."}
                </>
              }
              actions={
                activeLease.acceptedPaymentMethod ===
                  PaymentMethodEnum.AUTO_DEBIT &&
                !paymentMethod?.hasPaymentMethod &&
                !isPaystack
                  ? [
                      {
                        label: "Set Up Now",
                        onClick: handleSetupPayment,
                        variant: "primary" as const,
                      },
                    ]
                  : []
              }
            />
          )}

        {firstActionablePayment && !isPendingDeactivation && (
          <Banner
            type={actionablePaymentBannerType}
            icon="bx-credit-card"
            title={
              firstActionablePayment.status === PaymentRecordStatus.OVERDUE
                ? firstActionablePayment.paymentType ===
                  PaymentRecordType.MAINTENANCE
                  ? t("repairChargeOverdue")
                  : t("rentOverdue")
                : firstActionablePayment.paymentType ===
                    PaymentRecordType.MAINTENANCE
                  ? t("repairChargeDue")
                  : t("paymentDue")
            }
            description={
              <>
                {t.rich(
                  firstActionablePayment.status === PaymentRecordStatus.OVERDUE
                    ? "paymentOverdueDesc"
                    : "paymentDueDesc",
                  {
                    // What the tenant will actually pay: rent plus any bank fee
                    amount: formatCurrency(
                      firstActionablePayment.baseAmount +
                        (firstActionablePayment.tenantFee ?? 0),
                      activeLease?.currency
                    ),
                    date: formatDate(firstActionablePayment.dueDate, {
                      displayFormat: "shortMonth",
                    }),
                    strong: (chunks) => <strong>{chunks}</strong>,
                  }
                )}
                {firstActionablePayment.lineItems &&
                  firstActionablePayment.lineItems.length > 0 &&
                  ` ${t("paymentIncludes", {
                    items: firstActionablePayment.lineItems
                      .map((item) => item.description)
                      .join(", "),
                  })}`}
                {firstActionablePayment.failure?.reason && (
                  <>
                    {" "}
                    {t.rich("paymentNote", {
                      reason: firstActionablePayment.failure.reason,
                      strong: (chunks) => <strong>{chunks}</strong>,
                    })}
                  </>
                )}
                {!firstActionablePayment.failure?.reason &&
                  ` ${
                    isPaystack
                      ? paymentMethod?.hasPaymentMethod
                        ? t("payNowSavedCard")
                        : t("payByCardSavesCard")
                      : paymentMethod?.hasPaymentMethod
                        ? t("payNowLinkedBank")
                        : t("setUpBankForOnlinePayments")
                  }`}
              </>
            }
            actions={[
              isPaystack && !paymentMethod?.hasPaymentMethod
                ? {
                    label: t("payByCard"),
                    onClick: handleDashboardPayNow,
                    variant: "primary",
                  }
                : paymentMethod?.hasPaymentMethod
                  ? {
                      label: isPayingFirst ? "Processing..." : "Pay Now",
                      onClick: handleDashboardPayNow,
                      variant: "primary",
                      loading: isPayingFirst,
                      disabled: isPayingFirst,
                    }
                  : {
                      label: "Set Up Payment & Pay",
                      onClick: handleSetupPayment,
                      variant: "primary",
                    },
            ]}
          />
        )}

        {isInGracePeriod && (
          <Banner
            type="warning"
            icon="bx-time-five"
            title="Lease in Grace Period"
            description={
              gracePeriodDaysRemaining > 0
                ? `Your lease has ended. You have ${gracePeriodDaysRemaining} day${gracePeriodDaysRemaining !== 1 ? "s" : ""} remaining in your grace period before it is officially closed.`
                : "Your lease grace period is ending soon. The lease will be officially closed shortly."
            }
          />
        )}

        {!isInGracePeriod &&
          activeLease?.isExpiringSoon &&
          activeLease.daysUntilExpiry != null && (
            <Banner
              type={activeLease.daysUntilExpiry <= 7 ? "error" : "warning"}
              icon="bx-error"
              title={
                activeLease.daysUntilExpiry < 0
                  ? t("leaseExpired")
                  : t("leaseExpiringSoon")
              }
              description={
                activeLease.daysUntilExpiry < 0
                  ? t("leaseExpiredDesc")
                  : activeLease.daysUntilExpiry === 0
                    ? t("leaseExpiresToday")
                    : t("leaseExpiringDesc", {
                        days: activeLease.daysUntilExpiry,
                      })
              }
            />
          )}

        <PanelsWrapper>
          <Panel>
            <PanelHeader
              headerTitleComponent={
                <div className="tenant-lease-summary__panel-title">
                  <h4>{t("activeLease")}</h4>
                  {activeLease && (
                    <Link
                      href={`/tenants/${cuid}/${uid}/lease/${activeLease.luid}`}
                      className="tenant-lease-summary__panel-link"
                    >
                      {t("viewDetails")} <Icon name="bx-right-arrow-alt" />
                    </Link>
                  )}
                </div>
              }
            />
            <PanelContent>
              {activeLease ? (
                <div className="tenant-lease-summary">
                  {/* Hero rent block */}
                  <div className="tenant-lease-summary__hero">
                    <div className="tenant-lease-summary__hero-left">
                      <span className="tenant-lease-summary__rent-label">
                        {t("monthlyRent")}
                      </span>
                      <span className="tenant-lease-summary__rent-amount">
                        {formatCurrency(totalMonthlyRent, activeLease.currency)}
                      </span>
                      {financialSummary &&
                        financialSummary.rentAmountRaw >
                          activeLease.rentAmount && (
                          <div className="tenant-lease-summary__fee-breakdown">
                            <span className="tenant-lease-summary__fee-row">
                              <span>{t("baseRent")}</span>
                              <span>
                                {formatCurrency(
                                  activeLease.rentAmount,
                                  activeLease.currency
                                )}
                              </span>
                            </span>
                            {(financialSummary.managementFeeRaw ?? 0) > 0 && (
                              <span className="tenant-lease-summary__fee-row">
                                <span>{t("managementFee")}</span>
                                <span>
                                  {formatCurrency(
                                    financialSummary.managementFeeRaw!,
                                    activeLease.currency
                                  )}
                                </span>
                              </span>
                            )}
                            {(financialSummary.petFeeRaw ?? 0) > 0 && (
                              <span className="tenant-lease-summary__fee-row">
                                <span>{t("petFee")}</span>
                                <span>
                                  {formatCurrency(
                                    financialSummary.petFeeRaw!,
                                    activeLease.currency
                                  )}
                                </span>
                              </span>
                            )}
                          </div>
                        )}
                    </div>
                    <div className="tenant-lease-summary__hero-right">
                      <div className="tenant-lease-summary__id">
                        <span className="tenant-lease-summary__number">
                          {activeLease.leaseNumber}
                        </span>
                        {badge && (
                          <StatusBadge status={badge.status}>
                            {badge.label}
                          </StatusBadge>
                        )}
                      </div>
                      {activeLease.propertyName && (
                        <p className="tenant-lease-summary__property-name muted">
                          {activeLease.propertyName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Info grid */}
                  <div className="tenant-lease-summary__grid">
                    <div className="tenant-lease-summary__field tenant-lease-summary__field--full">
                      <span className="tenant-lease-summary__field-label">
                        <Icon name="bx-map-pin" /> {t("property")}
                      </span>
                      <span className="tenant-lease-summary__field-value">
                        {activeLease.propertyAddress || "—"}
                      </span>
                    </div>

                    {activeLease.unitNumber && (
                      <div className="tenant-lease-summary__field">
                        <span className="tenant-lease-summary__field-label">
                          <Icon name="bx-door-open" /> {t("unit")}
                        </span>
                        <span className="tenant-lease-summary__field-value">
                          {activeLease.unitNumber}
                        </span>
                      </div>
                    )}

                    <div className="tenant-lease-summary__field">
                      <span className="tenant-lease-summary__field-label">
                        <Icon name="bx-calendar-check" /> {t("leaseStart")}
                      </span>
                      <span className="tenant-lease-summary__field-value">
                        {activeLease.startDate
                          ? formatDate(activeLease.startDate, {
                              displayFormat: "shortMonth",
                            })
                          : "—"}
                      </span>
                    </div>

                    <div className="tenant-lease-summary__field">
                      <span className="tenant-lease-summary__field-label">
                        <Icon name="bx-calendar-x" /> {t("leaseEnd")}
                      </span>
                      <span className="tenant-lease-summary__field-value">
                        {activeLease.endDate
                          ? formatDate(activeLease.endDate, {
                              displayFormat: "shortMonth",
                            })
                          : t("monthToMonth")}
                      </span>
                    </div>

                    {isInGracePeriod && (
                      <div className="tenant-lease-summary__field tenant-lease-summary__field--full">
                        <span className="tenant-lease-summary__expiry-warning">
                          <Icon name="bx-time-five" />
                          Grace period — {gracePeriodDaysRemaining} day
                          {gracePeriodDaysRemaining !== 1 ? "s" : ""} remaining
                        </span>
                      </div>
                    )}
                    {!isInGracePeriod && activeLease.isExpiringSoon && (
                      <div className="tenant-lease-summary__field tenant-lease-summary__field--full">
                        <span className="tenant-lease-summary__expiry-warning">
                          <Icon name="bx-error" />
                          {activeLease.daysUntilExpiry === 0
                            ? autoRenew
                              ? `Lease expires today — auto-renewal enabled (${renewalTermMonths ?? 12} months)`
                              : "Lease expires today"
                            : autoRenew
                              ? `Lease expires in ${activeLease.daysUntilExpiry} ${activeLease.daysUntilExpiry === 1 ? "day" : "days"} — auto-renewal enabled (${renewalTermMonths ?? 12} months)`
                              : `Lease expires in ${activeLease.daysUntilExpiry} ${activeLease.daysUntilExpiry === 1 ? "day" : "days"}`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : mostRecentExpiredLease ? (
                <div className="tenant-lease-summary tenant-lease-summary--expired">
                  <Banner
                    type="error"
                    icon="bx-error-circle"
                    title="Lease Expired"
                    description={`Your lease at ${mostRecentExpiredLease.propertyName || mostRecentExpiredLease.propertyAddress} expired on ${formatDate(mostRecentExpiredLease.endDate, { displayFormat: "shortMonth" })}.`}
                  />
                  <div className="tenant-lease-summary__actions">
                    <Link
                      href={`/tenants/${cuid}/${uid}/lease/${mostRecentExpiredLease.luid}`}
                      className="btn btn-primary"
                    >
                      View Lease Details
                    </Link>
                    <Link
                      href={`/tenants/${cuid}/${uid}/payments`}
                      className="btn btn-outline"
                    >
                      Payment History
                    </Link>
                  </div>
                  <p className="muted">
                    Your property manager has been notified. Please contact them
                    for next steps.
                  </p>
                </div>
              ) : (
                <div className="detail-empty-state">
                  <Icon name="bx-file-blank" />
                  <h3>{t("noActiveLease")}</h3>
                  <p>{t("noActiveLeaseDesc")}</p>
                </div>
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>

        {/* ── Renewal status banners ─────────────────────────────── */}
        {renewalRequest?.status === "pending" && (
          <Banner
            type="warning"
            icon="bx-time-five"
            title="Renewal Request Pending"
            description={`Your renewal request for ${renewalRequest.requestedTermMonths} month${renewalRequest.requestedTermMonths !== 1 ? "s" : ""} is being reviewed.`}
          />
        )}
        {renewalRequest?.status === "approved" && (
          <Banner
            type="success"
            icon="bx-check-circle"
            title="Renewal Approved"
            description="Your renewal has been approved! A new lease is being prepared."
          />
        )}
        {renewalRequest?.status === "rejected" && (
          <Banner
            type="error"
            icon="bx-x-circle"
            title="Renewal Request Declined"
            description={
              renewalRequest.decision?.rejectionReason
                ? `Reason: "${renewalRequest.decision.rejectionReason}"`
                : "Your renewal request was declined. Contact your property manager."
            }
          />
        )}
      </div>

      <PayConfirmModal
        payment={confirmPayment}
        paymentMethod={paymentMethod}
        currency={activeLease?.currency ?? "USD"}
        isOpen={!!confirmPayment}
        onClose={() => setConfirmPayment(null)}
        onConfirm={handleDashboardConfirmPay}
        onPayWithCard={handleDashboardPayWithCard}
        isProcessing={isPayingFirst}
        isRedirecting={isDashboardRedirecting}
      />
    </div>
  );
}
