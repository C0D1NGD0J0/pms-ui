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
  SubmitVacateRequestPayload,
  OffboardingStatus,
} from "@interfaces/offboarding.interface";
import type {
  LeaseFinancialSummary,
  LeasePropertyDetail,
  LeaseUnitDetails,
  LeaseStatusEnum,
  LeaseDetailData,
} from "@interfaces/lease.interface";

import { VacateRequestModal } from "../components/VacateRequestModal";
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
  leasePayments: PaymentListItem[];
  currentRent: PaymentListItem | null;
  canPayNow: boolean;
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
  currentRent,
  canPayNow,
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
}: TenantLeaseDetailViewProps) {
  const t = useTranslations("tenantPortal.lease");
  const backHref = `/tenants/${cuid}/${uid}/lease`;
  const newRequestHref = `/tenants/${cuid}/${uid}/service-requests/new`;

  const [showVacateModal, setShowVacateModal] = useState(false);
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
              <Link href={newRequestHref} className="btn btn-primary">
                <Icon name="bx-plus" /> Service Request
              </Link>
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

  const overviewItems = [
    {
      icon: "bx-badge-check",
      label: "Status",
      value: <StatusBadge status={badge.status}>{badge.label}</StatusBadge>,
    },
    { icon: "bx-file", label: "Lease Type", value: leaseType },
    {
      icon: "bx-pen",
      label: "Signing Method",
      value:
        lease.signingMethod
          ?.replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()) ?? "—",
    },
    ...(lease.duration.moveInDate
      ? [
          {
            icon: "bx-door-open",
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
      icon: "bx-calendar",
      label: "Rent Due",
      value: `Day ${lease.fees.rentDueDay} of each month`,
    },
    ...(lease.fees.lateFeeAmount
      ? [
          {
            icon: "bx-error",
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
            icon: "bx-credit-card",
            label: "Payment Method",
            value: lease.fees.acceptedPaymentMethod
              .replace(/_/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase()),
          },
        ]
      : []),
  ];

  const propertyItems = [
    { icon: "bx-buildings", label: "Property", value: property?.name ?? "—" },
    {
      icon: "bx-map-pin",
      label: "Address",
      value: property?.address?.fullAddress ?? "—",
    },
    {
      icon: "bx-home",
      label: "Type",
      value:
        property?.propertyType
          ?.replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()) ?? "—",
    },
    ...(unit?.unitNumber
      ? [{ icon: "bx-door-open", label: "Unit", value: unit.unitNumber }]
      : []),
    ...((unit?.specifications?.bedrooms ?? 0) > 0
      ? [
          {
            icon: "bx-bed",
            label: "Bedrooms",
            value: String(unit?.specifications?.bedrooms),
          },
        ]
      : []),
    ...((unit?.specifications?.bathrooms ?? 0) > 0
      ? [
          {
            icon: "bx-bath",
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
    color?: "primary" | "success" | "warning" | "danger";
    trend?: { value: string; direction: "up" | "down" | "neutral" };
  };

  const summaryCards: SummaryCard[] = [
    {
      key: "base-rent",
      label: "Base Rent",
      value: formatCurrency(lease.fees.rentAmount, lease.fees.currency),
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
            icon: <Icon name="bx-cat" />,
          },
        ] as SummaryCard[])
      : []),
    {
      key: "security-deposit",
      label: "Security Deposit",
      value: formatCurrency(lease.fees.securityDeposit, lease.fees.currency),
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
              !isInGracePeriod && (
                <Button
                  label="Request to Vacate"
                  icon={<Icon name="bx-log-out" />}
                  className="btn-warning"
                  onClick={() => setShowVacateModal(true)}
                />
              )}
            <Link href={newRequestHref} className="btn btn-primary">
              <Icon name="bx-plus" /> Service Request
            </Link>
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

        {/* ── Grace period banner ───────────────────────────────────── */}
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
            actions={[
              {
                label: "Submit New Request",
                onClick: () => setShowVacateModal(true),
                variant: "primary",
              },
            ]}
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

        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: t("paymentStatus") }} />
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
              <div className="mr-panel-actions">
                {canPayNow && (
                  <Button
                    label="Pay Now"
                    className="btn btn-primary btn-sm"
                    icon={<Icon name="bx-credit-card" />}
                    onClick={handlePayNow}
                  />
                )}
                <Link
                  href={`/tenants/${cuid}/${uid}/payments`}
                  className="btn btn-outline btn-sm"
                >
                  <Icon name="bx-history" /> Payment History
                </Link>
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>

        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: t("leaseOverview") }} />
            <PanelContent>
              <div className="info-list">
                {overviewItems.map((item) => (
                  <ListItem
                    key={item.label}
                    variant="info"
                    icon={item.icon}
                    title={item.label}
                    subtitle={item.value}
                  />
                ))}
              </div>
            </PanelContent>
          </Panel>

          <Panel>
            <PanelHeader header={{ title: t("financialTerms") }} />
            <PanelContent>
              <div className="info-list">
                {financialItems.map((item) => (
                  <ListItem
                    key={item.label}
                    variant="info"
                    icon={item.icon}
                    title={item.label}
                    subtitle={item.value}
                  />
                ))}
              </div>
            </PanelContent>
          </Panel>

          {property && (
            <Panel>
              <PanelHeader header={{ title: t("propertyAndUnit") }} />
              <PanelContent>
                <div className="info-list">
                  {propertyItems.map((item) => (
                    <ListItem
                      key={item.label}
                      variant="info"
                      icon={item.icon}
                      title={item.label}
                      subtitle={item.value}
                    />
                  ))}
                </div>
              </PanelContent>
            </Panel>
          )}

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
    </div>
  );
}
