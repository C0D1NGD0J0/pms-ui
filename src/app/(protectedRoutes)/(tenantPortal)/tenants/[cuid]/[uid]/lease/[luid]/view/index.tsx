import Link from "next/link";
import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { ListItem } from "@components/ListItem";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import { Timeline } from "@components/Timeline/Timeline";
import { useFeatureAccess } from "@hooks/useFeatureAccess";
import { DocumentsTab, DocumentData } from "@components/UserDetail";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type {
  PaymentMethodData,
  PaymentListItem,
} from "@interfaces/payment.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  SubmitRenewalRequestPayload,
  SubmitVacateRequestPayload,
  OffboardingStatus,
  RenewalRequest,
} from "@interfaces/offboarding.interface";
import type {
  LeaseFinancialSummary,
  LeasePropertyDetail,
  LeaseUnitDetails,
  LeaseStatusEnum,
  LeaseDetailData,
} from "@interfaces/lease.interface";

import { VacateRequestModal } from "../components/VacateRequestModal";
import { RenewalRequestModal } from "../components/RenewalRequestModal";
import { PayConfirmModal } from "../../../payments/components/PayConfirmModal";
import {
  STATUS_BADGE_MAP,
  formatLeaseType,
} from "../hooks/useTenantLeaseDetailLogic";

interface TenantLeaseDetailViewProps {
  cuid: string;
  uid: string;
  isLoading: boolean;
  isError: boolean;
  lease: LeaseDetailData | null;
  property: LeasePropertyDetail | null;
  unit: LeaseUnitDetails | undefined;
  financialSummary: LeaseFinancialSummary | null;
  documentRows: DocumentData[];
  leasePayments: PaymentListItem[];
  currentRent: PaymentListItem | null;
  canPayNow: boolean;
  daysUntilExpiry: number | null;
  isExpiringSoon: boolean;
  isInGracePeriod: boolean;
  gracePeriodDaysRemaining: number;
  paymentMethod: PaymentMethodData | null;
  confirmPayment: PaymentListItem | null;
  setConfirmPayment: (p: PaymentListItem | null) => void;
  isPayingCharge: boolean;
  isRedirecting: boolean;
  handlePayNow: () => void;
  handleConfirmPay: () => void;
  handlePayWithCard: (pytuid: string) => void;
  onSubmitVacateRequest: (payload: SubmitVacateRequestPayload) => Promise<void>;
  isSubmittingVacateRequest: boolean;
  offboardingStatus: OffboardingStatus | null;
  renewalRequest: RenewalRequest | null;
  autoRenew: boolean;
  renewalTermMonths: number | null;
  onSubmitRenewalRequest: (
    payload: SubmitRenewalRequestPayload
  ) => Promise<void>;
  isSubmittingRenewalRequest: boolean;
}

export function TenantLeaseDetailView({
  cuid,
  uid,
  isLoading,
  isError,
  lease,
  property,
  unit,
  financialSummary,
  documentRows,
  currentRent,
  canPayNow,
  daysUntilExpiry,
  isExpiringSoon,
  isInGracePeriod,
  gracePeriodDaysRemaining,
  paymentMethod,
  confirmPayment,
  setConfirmPayment,
  isPayingCharge,
  isRedirecting,
  handlePayNow,
  handleConfirmPay,
  handlePayWithCard,
  onSubmitVacateRequest,
  isSubmittingVacateRequest,
  offboardingStatus,
  renewalRequest,
  autoRenew,
  renewalTermMonths,
  onSubmitRenewalRequest,
  isSubmittingRenewalRequest,
}: TenantLeaseDetailViewProps) {
  const t = useTranslations("tenantPortal.lease");
  const { isPendingDeactivation } = useUnifiedPermissions();
  const { included: hasServiceRequests } = useFeatureAccess(
    "maintenanceRequestService"
  );
  const backHref = `/tenants/${cuid}/${uid}/lease`;
  const newRequestHref = `/tenants/${cuid}/${uid}/service-requests/new`;

  const [showVacateModal, setShowVacateModal] = useState(false);
  const [showRenewalModal, setShowRenewalModal] = useState(false);
  const vacateRequest = lease?.vacateRequest ?? null;

  if (isLoading) {
    return <Loading description={t("loading")} size="regular" />;
  }

  if (isError || !lease) {
    return (
      <div className="page tenant-portal-lease-detail">
        <PageHeader
          title={t("leaseDetails")}
          withBreadcrumb={false}
          headerBtn={
            <div className="tld-header-actions">
              {hasServiceRequests && (
                <Link href={newRequestHref} className="btn btn-primary">
                  <Icon name="bx-plus" /> Service Request
                </Link>
              )}
              <Link href={backHref} className="btn btn-outline">
                <Icon name="bx-arrow-back" /> Back to Leases
              </Link>
            </div>
          }
        />
        <div className="page-content">
          <div className="detail-empty-state">
            <Icon name="bx-error-circle" />
            <h3>Lease not found</h3>
            <p>This lease could not be loaded. Please try again.</p>
          </div>
        </div>
      </div>
    );
  }

  const badge = isInGracePeriod
    ? { status: "warning" as const, label: "Grace Period" }
    : (STATUS_BADGE_MAP[lease.status as LeaseStatusEnum] ?? {
        status: "inactive" as const,
        label: lease.status,
      });

  const leaseType = formatLeaseType(lease.type);

  const primaryColor =
    "hsla(var(--color-primary-h), var(--color-primary-s), var(--color-primary-l), 1)";
  const warningColor =
    "hsla(var(--color-warning-h), var(--color-warning-s), var(--color-warning-l), 1)";
  const successColor =
    "hsla(var(--color-success-h), var(--color-success-s), var(--color-success-l), 1)";

  const overviewItems = [
    {
      icon: <Icon name="bx-badge-check" color={primaryColor} />,
      label: "Status",
      value: <StatusBadge status={badge.status}>{badge.label}</StatusBadge>,
    },
    {
      icon: <Icon name="bx-file" color={primaryColor} />,
      label: "Lease Type",
      value: leaseType,
    },
    {
      icon: <Icon name="bx-pen" color={primaryColor} />,
      label: "Signing Method",
      value:
        lease.signingMethod
          ?.replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()) ?? "—",
    },
    ...(lease.duration.moveInDate
      ? [
          {
            icon: <Icon name="bx-door-open" color={primaryColor} />,
            label: "Move-in Date",
            value: formatDate(lease.duration.moveInDate as string, {
              displayFormat: "shortMonth",
            }),
          },
        ]
      : []),
  ];

  const financialItems = [
    {
      icon: <Icon name="bx-calendar" color={warningColor} />,
      label: "Rent Due",
      value: `Day ${lease.fees.rentDueDay} of each month`,
    },
    ...(lease.fees.lateFeeAmount
      ? [
          {
            icon: <Icon name="bx-error" color={warningColor} />,
            label: "Late Fee",
            value: formatCurrency(
              lease.fees.lateFeeAmount,
              lease.fees.currency
            ),
          },
        ]
      : []),
    ...(lease.fees.acceptedPaymentMethod
      ? [
          {
            icon: <Icon name="bx-credit-card" color={warningColor} />,
            label: "Payment Method",
            value: lease.fees.acceptedPaymentMethod
              .replace(/_/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase()),
          },
        ]
      : []),
    ...(lease.fees.acceptedPaymentMethod === "auto-debit"
      ? [
          {
            icon: <Icon name="bx-transfer" color={warningColor} />,
            label: t("bankTransferFee"),
            value:
              lease.fees.processingFeePayer === "tenant"
                ? t("feePaidByTenant")
                : t("feePaidByLandlord"),
          },
        ]
      : []),
  ];

  const propertyItems = [
    {
      icon: <Icon name="bx-buildings" color={successColor} />,
      label: "Property",
      value: property?.name ?? "—",
    },
    {
      icon: <Icon name="bx-map-pin" color={successColor} />,
      label: "Address",
      value: property?.address?.fullAddress ?? "—",
    },
    {
      icon: <Icon name="bx-home" color={successColor} />,
      label: "Type",
      value:
        property?.propertyType
          ?.replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()) ?? "—",
    },
    ...(unit?.unitNumber
      ? [
          {
            icon: <Icon name="bx-door-open" color={successColor} />,
            label: "Unit",
            value: unit.unitNumber,
          },
        ]
      : []),
    ...((unit?.specifications?.bedrooms ?? 0) > 0
      ? [
          {
            icon: <Icon name="bx-bed" color={successColor} />,
            label: "Bedrooms",
            value: String(unit?.specifications?.bedrooms),
          },
        ]
      : []),
    ...((unit?.specifications?.bathrooms ?? 0) > 0
      ? [
          {
            icon: <Icon name="bx-bath" color={successColor} />,
            label: "Bathrooms",
            value: String(unit?.specifications?.bathrooms),
          },
        ]
      : []),
  ];

  type SummaryCard = {
    key: string;
    label: string;
    value: string;
    icon: React.ReactNode;
    color?: "primary" | "success" | "warning" | "danger" | "info";
    trend?: { value: string; direction: "up" | "down" | "neutral" };
  };

  const summaryCards: SummaryCard[] = [
    {
      key: "base-rent",
      label: "Base Rent",
      // Leases paid yearly show the yearly amount
      value:
        lease.fees.paymentFrequency === "annual" && lease.fees.annualRentAmount
          ? t("perYear", {
              amount: formatCurrency(
                lease.fees.annualRentAmount,
                lease.fees.currency
              ),
            })
          : formatCurrency(lease.fees.rentAmount, lease.fees.currency),
      color: "primary",
      icon: <Icon name="bx-dollar-circle" />,
      trend:
        financialSummary &&
        financialSummary.rentAmountRaw > lease.fees.rentAmount
          ? {
              value: `Total: ${formatCurrency(financialSummary.rentAmountRaw, lease.fees.currency)}/mo`,
              direction: "neutral",
            }
          : undefined,
    },
    ...(financialSummary && (financialSummary.managementFeeRaw ?? 0) > 0
      ? ([
          {
            key: "management-fee",
            label: "Management Fee",
            value: formatCurrency(
              financialSummary.managementFeeRaw!,
              lease.fees.currency
            ),
            color: "warning",
            icon: <Icon name="bx-building" />,
          },
        ] as SummaryCard[])
      : []),
    ...(financialSummary && (financialSummary.petFeeRaw ?? 0) > 0
      ? ([
          {
            key: "pet-fee",
            label: "Pet Fee",
            value: formatCurrency(
              financialSummary.petFeeRaw!,
              lease.fees.currency
            ),
            color: "warning",
            icon: <Icon name="bx-cat" />,
          },
        ] as SummaryCard[])
      : []),
    {
      key: "security-deposit",
      label: "Security Deposit",
      value: formatCurrency(lease.fees.securityDeposit, lease.fees.currency),
      color: "success",
      icon: <Icon name="bx-shield" />,
    },
    ...(financialSummary && (financialSummary.petDepositRaw ?? 0) > 0
      ? ([
          {
            key: "pet-deposit",
            label: "Pet Deposit",
            value: formatCurrency(
              financialSummary.petDepositRaw!,
              lease.fees.currency
            ),
            icon: <Icon name="bx-paw" />,
          },
        ] as SummaryCard[])
      : []),
    {
      key: "lease-start",
      label: "Lease Start",
      value: lease.duration.startDate
        ? formatDate(lease.duration.startDate as string, {
            displayFormat: "shortMonth",
          })
        : "—",
      color: "info",
      icon: <Icon name="bx-calendar-check" />,
    },
    {
      key: "lease-end",
      label: "Lease End",
      value: lease.duration.endDate
        ? formatDate(lease.duration.endDate as string, {
            displayFormat: "shortMonth",
          })
        : "Month-to-month",
      color: "danger",
      icon: <Icon name="bx-calendar-x" />,
    },
  ];

  const summaryCols = Math.min(4, Math.max(2, summaryCards.length)) as
    | 2
    | 3
    | 4;

  return (
    <div className="page tenant-portal-lease-detail">
      <PageHeader
        title={`Lease ${lease.leaseNumber}`}
        subtitle={property?.address?.fullAddress}
        withBreadcrumb={false}
        headerBtn={
          <div className="tld-header-actions">
            {lease.status === "active" &&
              !vacateRequest &&
              !isInGracePeriod &&
              !isPendingDeactivation &&
              (daysUntilExpiry == null || daysUntilExpiry > 0) && (
                <Button
                  label="Request to Vacate"
                  icon={<Icon name="bx-log-out" />}
                  className="btn-warning"
                  onClick={() => setShowVacateModal(true)}
                />
              )}
            {hasServiceRequests &&
              !isPendingDeactivation &&
              !isInGracePeriod &&
              (daysUntilExpiry == null || daysUntilExpiry > 0) && (
                <Link href={newRequestHref} className="btn btn-primary">
                  <Icon name="bx-plus" /> Service Request
                </Link>
              )}
            <Link href={backHref} className="btn btn-outline">
              <Icon name="bx-arrow-back" /> Back to Leases
            </Link>
          </div>
        }
      />

      <div className="page-content">
        <CardGrid cols={summaryCols}>
          {summaryCards.map((c) => (
            <Card
              key={c.key}
              label={c.label}
              value={c.value}
              color={c.color}
              icon={c.icon}
              trend={c.trend}
            />
          ))}
        </CardGrid>

        {/* ── How to pay (rent paid outside the app, e.g. bank transfer) ── */}
        {lease.fees.acceptedPaymentMethod !== "auto-debit" &&
          lease.fees.paymentInstructions && (
            <Banner
              type="info"
              icon="bx-info-circle"
              title={t("howToPay")}
              description={lease.fees.paymentInstructions}
            />
          )}

        {/* ── Grace period banner ───────────────────────────────────── */}
        {isInGracePeriod && (
          <Banner
            type={gracePeriodDaysRemaining <= 1 ? "error" : "warning"}
            icon="bx-time-five"
            title="Lease in Grace Period"
            description={
              gracePeriodDaysRemaining > 0
                ? `Your lease has ended. You have ${gracePeriodDaysRemaining} day${gracePeriodDaysRemaining !== 1 ? "s" : ""} remaining in your grace period before it is officially closed. Please contact your property manager to discuss your options.`
                : "Your lease grace period ends today. The lease will be officially closed shortly."
            }
          />
        )}

        {/* ── Expiring today banner ─────────────────────────────────── */}
        {!isInGracePeriod &&
          daysUntilExpiry != null &&
          daysUntilExpiry <= 7 &&
          daysUntilExpiry > 0 &&
          !vacateRequest && (
            <Banner
              type={daysUntilExpiry <= 3 ? "error" : "warning"}
              icon="bx-error"
              title="Lease Expiring Soon"
              description={
                daysUntilExpiry === 1
                  ? "Your lease expires tomorrow. Please contact your property manager."
                  : `Your lease expires in ${daysUntilExpiry} days. Please contact your property manager to discuss renewal or move-out options.`
              }
            />
          )}

        {vacateRequest?.status === "pending" && (
          <Banner
            type="warning"
            title="Vacate Request Pending"
            icon="bx-time-five"
            description={
              <>
                Your request to vacate by{" "}
                {formatDate(vacateRequest.requestedMoveOutDate, {
                  displayFormat: "shortMonth",
                })}{" "}
                is awaiting review from your property manager.
                <br />
                Submitted:{" "}
                {formatDate(vacateRequest.submittedAt, {
                  displayFormat: "shortMonth",
                })}
              </>
            }
          />
        )}

        {vacateRequest?.status === "rejected" && (
          <Banner
            type="error"
            title="Vacate Request Declined"
            icon="bx-x-circle"
            description={
              <>
                Your request to vacate was declined.
                {vacateRequest.decision?.rejectionReason && (
                  <>
                    <br />
                    Reason: &ldquo;{vacateRequest.decision.rejectionReason}
                    &rdquo;
                  </>
                )}
              </>
            }
            actions={
              isPendingDeactivation
                ? []
                : [
                    {
                      label: "Submit New Request",
                      onClick: () => setShowVacateModal(true),
                      variant: "primary",
                    },
                  ]
            }
          />
        )}

        {vacateRequest?.status === "approved" && (
          <>
            <Banner
              type="success"
              title="Vacate Request Approved"
              icon="bx-check-circle"
              description={
                <>
                  Your move-out date is set for{" "}
                  {formatDate(
                    vacateRequest.decision?.adjustedMoveOutDate ||
                      vacateRequest.requestedMoveOutDate,
                    { displayFormat: "shortMonth" }
                  )}
                  . Your property manager will schedule a move-out inspection.
                </>
              }
            />

            {offboardingStatus && (
              <PanelsWrapper>
                <Panel>
                  <PanelHeader header={{ title: "Move-Out Progress" }} />
                  <PanelContent>
                    <Timeline
                      ariaLabel="Move-out progress"
                      items={[
                        {
                          title: "Vacate request approved",
                          date: offboardingStatus.terminationDate
                            ? formatDate(offboardingStatus.terminationDate, {
                                displayFormat: "shortMonth",
                              })
                            : "Completed",
                          completed: true,
                        },
                        {
                          title: "Lease termination scheduled",
                          date: offboardingStatus.leaseTerminated
                            ? "Completed"
                            : "Pending",
                          completed: offboardingStatus.leaseTerminated,
                        },
                        {
                          title: "Move-out inspection",
                          date: offboardingStatus.inspectionScheduledDate
                            ? formatDate(
                                offboardingStatus.inspectionScheduledDate,
                                { displayFormat: "shortMonth" }
                              )
                            : "Pending",
                          completed:
                            offboardingStatus.inspectionStatus === "completed",
                        },
                        {
                          title: "Security deposit refund",
                          date:
                            offboardingStatus.depositRefundStatus === "refunded"
                              ? "Refunded"
                              : offboardingStatus.depositRefundStatus ===
                                  "not_applicable"
                                ? "N/A"
                                : "Pending",
                          completed:
                            offboardingStatus.depositRefundStatus ===
                              "refunded" ||
                            offboardingStatus.depositRefundStatus ===
                              "not_applicable",
                        },
                      ]}
                    />
                  </PanelContent>
                </Panel>
              </PanelsWrapper>
            )}
          </>
        )}

        {/* ── Renewal banners ──────────────────────────────────────── */}
        {autoRenew && (isExpiringSoon || isInGracePeriod) && (
          <Banner
            type="info"
            icon="bx-refresh"
            title="Auto-Renewal Enabled"
            description={`Your lease is set to auto-renew for ${renewalTermMonths ?? 12} month${(renewalTermMonths ?? 12) !== 1 ? "s" : ""}.`}
          />
        )}

        {!autoRenew &&
          isExpiringSoon &&
          !isInGracePeriod &&
          !vacateRequest &&
          !renewalRequest &&
          !isPendingDeactivation && (
            <Banner
              type="info"
              icon="bx-calendar-event"
              title="Lease Expiring Soon"
              description="Your lease is expiring soon. Request a renewal from your property manager."
              actions={[
                {
                  label: "Request Renewal",
                  onClick: () => setShowRenewalModal(true),
                  variant: "primary",
                },
              ]}
            />
          )}

        {renewalRequest?.status === "pending" && (
          <Banner
            type="warning"
            icon="bx-time-five"
            title="Renewal Request Pending"
            description={`Your renewal request for ${renewalRequest.requestedTermMonths} month${renewalRequest.requestedTermMonths !== 1 ? "s" : ""} is being reviewed by your property manager.`}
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
              <>
                Your renewal request was declined.
                {renewalRequest.decision?.rejectionReason && (
                  <>
                    <br />
                    Reason: &ldquo;{renewalRequest.decision.rejectionReason}
                    &rdquo;
                  </>
                )}
                <br />
                Contact your property manager for more information.
              </>
            }
          />
        )}

        {/* ── Expired / Terminated lease banner ────────────────────── */}
        {(lease.status === "expired" || lease.status === "terminated") && (
          <Banner
            type="warning"
            icon="bx-info-circle"
            title="Lease Ended"
            description="This lease has ended. The information below is for your records."
          />
        )}

        <PanelsWrapper>
          <Panel>
            <PanelHeader
              header={{ title: t("paymentStatus") }}
              customFilters={
                <Link
                  href={`/tenants/${cuid}/${uid}/payments`}
                  className="btn btn-outline btn-sm"
                >
                  <Icon name="bx-history" /> Payment History
                </Link>
              }
            />
            <PanelContent>
              <div className="info-list">
                {(() => {
                  const now = new Date();
                  const isFirstMonth =
                    lease.duration.startDate &&
                    new Date(lease.duration.startDate as string).getMonth() ===
                      now.getMonth() &&
                    new Date(
                      lease.duration.startDate as string
                    ).getFullYear() === now.getFullYear();

                  return (
                    <>
                      {isFirstMonth ? (
                        <ListItem
                          variant="info"
                          icon="bx-door-open"
                          title="Move-in Payment"
                          subtitle={
                            currentRent?.status === "paid" ? (
                              <StatusBadge status="completed">
                                Paid
                                {currentRent.paidAt
                                  ? ` — ${formatDate(currentRent.paidAt, { displayFormat: "shortMonth" })}`
                                  : ""}
                              </StatusBadge>
                            ) : currentRent?.status === "overdue" ? (
                              <StatusBadge status="error">Overdue</StatusBadge>
                            ) : currentRent ? (
                              <StatusBadge status="warning">
                                Pending
                              </StatusBadge>
                            ) : (
                              <StatusBadge status="warning">
                                Not Yet Created
                              </StatusBadge>
                            )
                          }
                        />
                      ) : (
                        <ListItem
                          variant="info"
                          icon="bx-calendar-check"
                          title={`${now.toLocaleDateString("en-US", { month: "long", year: "numeric" })} Rent`}
                          subtitle={
                            currentRent?.status === "paid" ? (
                              <StatusBadge status="completed">
                                Paid
                                {currentRent.paidAt
                                  ? ` — ${formatDate(currentRent.paidAt, { displayFormat: "shortMonth" })}`
                                  : ""}
                              </StatusBadge>
                            ) : currentRent?.status === "overdue" ? (
                              <StatusBadge status="error">
                                Overdue — due{" "}
                                {formatDate(currentRent.dueDate, {
                                  displayFormat: "shortMonth",
                                })}
                              </StatusBadge>
                            ) : currentRent?.status === "failed" ? (
                              <StatusBadge status="error">
                                Payment Failed — due{" "}
                                {formatDate(currentRent.dueDate, {
                                  displayFormat: "shortMonth",
                                })}
                              </StatusBadge>
                            ) : currentRent ? (
                              <StatusBadge status="warning">
                                Pending — due{" "}
                                {formatDate(currentRent.dueDate, {
                                  displayFormat: "shortMonth",
                                })}
                              </StatusBadge>
                            ) : (
                              <span className="muted">
                                No charge this period
                              </span>
                            )
                          }
                        />
                      )}
                      <ListItem
                        variant="info"
                        icon="bx-money"
                        title="Total Paid"
                        subtitle={formatCurrency(
                          financialSummary?.totalPaid ?? 0,
                          lease.fees.currency
                        )}
                      />
                      <ListItem
                        variant="info"
                        icon="bx-wallet"
                        title="Outstanding"
                        subtitle={formatCurrency(
                          financialSummary?.totalOwed ?? 0,
                          lease.fees.currency
                        )}
                      />
                    </>
                  );
                })()}
              </div>
              {canPayNow && !isPendingDeactivation && (
                <div className="mr-panel-actions">
                  <Button
                    label="Pay Now"
                    className="btn btn-primary btn-sm"
                    icon={<Icon name="bx-credit-card" />}
                    onClick={handlePayNow}
                  />
                </div>
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>

        <PanelsWrapper>
          <Panel className="tld-accent-panel tld-accent-panel--overview">
            <PanelHeader
              headerTitleComponent={
                <span>
                  <Icon name="bx-file" /> {t("leaseOverview")}
                </span>
              }
            />
            <PanelContent>
              <div className="info-list">
                {overviewItems.map((item) => (
                  <div key={item.label} className="list-item list-item--info">
                    <div className="list-item__content">
                      <div className="list-item__icon">{item.icon}</div>
                      <div className="list-item__details">
                        <div className="list-item__info">
                          <span className="list-item__label">
                            {item.label}:
                          </span>
                          <span className="list-item__value">{item.value}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </PanelContent>
          </Panel>

          <Panel className="tld-accent-panel tld-accent-panel--financial">
            <PanelHeader
              headerTitleComponent={
                <span>
                  <Icon name="bx-dollar-circle" /> {t("financialTerms")}
                </span>
              }
            />
            <PanelContent>
              <div className="info-list">
                {financialItems.map((item) => (
                  <div key={item.label} className="list-item list-item--info">
                    <div className="list-item__content">
                      <div className="list-item__icon">{item.icon}</div>
                      <div className="list-item__details">
                        <div className="list-item__info">
                          <span className="list-item__label">
                            {item.label}:
                          </span>
                          <span className="list-item__value">{item.value}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </PanelContent>
          </Panel>

          {property && (
            <Panel className="tld-accent-panel tld-accent-panel--property">
              <PanelHeader
                headerTitleComponent={
                  <span>
                    <Icon name="bx-buildings" /> {t("propertyAndUnit")}
                  </span>
                }
              />
              <PanelContent>
                <div className="info-list">
                  {propertyItems.map((item) => (
                    <div key={item.label} className="list-item list-item--info">
                      <div className="list-item__content">
                        <div className="list-item__icon">{item.icon}</div>
                        <div className="list-item__details">
                          <div className="list-item__info">
                            <span className="list-item__label">
                              {item.label}:
                            </span>
                            <span className="list-item__value">
                              {item.value}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </PanelContent>
            </Panel>
          )}

          {/* DocumentsTab renders its own section title */}
          <Panel>
            <PanelContent>
              <DocumentsTab userType="tenant" documents={documentRows} />
            </PanelContent>
          </Panel>

          {lease.utilitiesIncluded && lease.utilitiesIncluded.length > 0 && (
            <Panel>
              <PanelHeader header={{ title: t("includedUtilities") }} />
              <PanelContent>
                <div className="property-amenity-grid">
                  {lease.utilitiesIncluded.map((u) => (
                    <span key={u} className="property-amenity-tag">
                      <Icon name="bx-check" />
                      {u
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (c) => c.toUpperCase())}
                    </span>
                  ))}
                </div>
              </PanelContent>
            </Panel>
          )}
        </PanelsWrapper>
      </div>

      <PayConfirmModal
        payment={confirmPayment}
        paymentMethod={paymentMethod}
        currency={currentRent?.currency ?? lease.fees.currency ?? "usd"}
        isOpen={!!confirmPayment}
        onClose={() => setConfirmPayment(null)}
        onConfirm={handleConfirmPay}
        onPayWithCard={() =>
          confirmPayment && handlePayWithCard(confirmPayment.pytuid)
        }
        isProcessing={isPayingCharge}
        isRedirecting={isRedirecting}
      />

      <VacateRequestModal
        isOpen={showVacateModal}
        onClose={() => setShowVacateModal(false)}
        isSubmitting={isSubmittingVacateRequest}
        onSubmit={async (data) => {
          await onSubmitVacateRequest(data);
          setShowVacateModal(false);
        }}
      />

      <RenewalRequestModal
        isOpen={showRenewalModal}
        onClose={() => setShowRenewalModal(false)}
        isSubmitting={isSubmittingRenewalRequest}
        onSubmit={async (data) => {
          await onSubmitRenewalRequest(data);
          setShowRenewalModal(false);
        }}
      />
    </div>
  );
}
