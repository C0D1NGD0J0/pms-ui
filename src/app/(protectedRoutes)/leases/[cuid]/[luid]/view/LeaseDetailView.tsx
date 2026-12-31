"use client";

import { useState } from "react";
import { Icon } from "@components/Icon";
import { Link } from "@components/Link";
import { Banner } from "@components/Banner";
import { useTranslations } from "next-intl";
import { TabContainer } from "@components/Tab";
import { Loading } from "@src/components/Loading";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { useEntitlements } from "@src/hooks/contexts";
import { formatCurrency } from "@utils/currencyMapper";
import { Button, Modal } from "@components/FormElements";
import { Timeline } from "@components/Timeline/Timeline";
import { SidebarLayout } from "@components/SidebarLayout";
import { LeaseHeader } from "@leases/components/LeaseHeader";
import { LeaseSidebar } from "@leases/components/LeaseSidebar";
import type { OverduePaymentSummary } from "@utils/paymentHelpers";
import { toDateInputString, formatDate } from "@utils/dateFormatter";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import { LeasePreviewModal } from "@leases/components/LeasePreviewModal";
import { VacateReviewModal } from "@leases/components/VacateReviewModal";
import { LeaseOverviewCards } from "@leases/components/LeaseOverviewCards";
import { PendingChangesBanner } from "@src/components/PendingChangesBanner";
import { TerminateLeaseModal } from "@leases/components/TerminateLeaseModal";
import { SendForSignatureModal } from "@leases/components/SendForSignatureModal";
import { ManualActivationModal } from "@leases/components/ManualActivationModal";
import { PendingChangesReviewModal } from "@src/components/PendingChangesReviewModal";
import { RenewalConfirmationModal } from "@leases/components/RenewalConfirmationModal";
import { RenewalRequestReviewModal } from "@leases/components/RenewalRequestReviewModal";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  ManualActivationPayload,
  TerminateLeasePayload,
  LeaseDetailResponse,
  LeaseDetailData,
  LeaseStatusEnum,
} from "@interfaces/lease.interface";

interface LeaseDetailViewProps {
  cuid: string;
  luid: string;
  lease: LeaseDetailData | undefined;
  responseData: LeaseDetailResponse["data"] | undefined;
  isLoading: boolean;
  error: Error | null;
  permissions: IUnifiedPermissions;
  previewHtml: string;
  isLoadingPreview: boolean;
  showSignatureModal: boolean;
  setShowSignatureModal: (show: boolean) => void;
  showPreviewModal: boolean;
  setShowPreviewModal: (show: boolean) => void;
  isSendingSignature: boolean;
  isChangesModalOpen: boolean;
  canSendForSignature: boolean;
  canManuallyActivate: boolean;
  canDecideRenewalRequest: boolean;
  isPendingSignatureStatus: boolean;
  isActiveStatus: boolean;
  isReadOnlyStatus: boolean;
  showManualActivationModal: boolean;
  setShowManualActivationModal: (show: boolean) => void;
  showTerminateModal: boolean;
  setShowTerminateModal: (show: boolean) => void;
  showCancelSignatureModal: boolean;
  setShowCancelSignatureModal: (show: boolean) => void;
  showRenewalConfirmationModal: boolean;
  setShowRenewalConfirmationModal: (show: boolean) => void;
  canRenewLease: boolean;
  canEditLease: boolean;
  canDeleteLease: boolean;
  handleDeleteLease: () => void;
  isDeleteLoading: boolean;
  tabItems: TabItem[];
  requestedTab?: string;
  handleTabChange: () => void;
  overdueSummary: OverduePaymentSummary | null;
  handleViewOverduePayments: () => void;
  handleBack: () => void;
  handleViewChanges: () => void;
  closeChangesModal: () => void;
  handleApproveChanges: (notes?: string) => Promise<void>;
  handleRejectChanges: (reason: string) => Promise<void>;
  handleModalSuccess: () => void;
  handleSendForSignature: () => Promise<void>;
  handlePreviewLease: () => void;
  handleGeneratePreview: () => void;
  handleManualActivation: (payload: ManualActivationPayload) => Promise<void>;
  handleTerminateLease: (data: TerminateLeasePayload) => Promise<void>;
  handleCancelSignatureRequest: () => Promise<void>;
  isManualActivationLoading: boolean;
  isTerminateLoading: boolean;
  isCancelSignatureLoading: boolean;
  isApproveLoading: boolean;
  isRejectLoading: boolean;
  offboardingStatus:
    | import("@interfaces/offboarding.interface").OffboardingStatus
    | null;
  handleApproveVacateRequest: (data: {
    adjustedMoveOutDate?: string;
  }) => Promise<void>;
  handleRejectVacateRequest: (data: {
    rejectionReason: string;
  }) => Promise<void>;
  isVacateDecisionLoading: boolean;
  handleApproveRenewalRequest: () => Promise<void>;
  handleRejectRenewalRequest: (data: {
    rejectionReason: string;
  }) => Promise<void>;
  isRenewalDecisionLoading: boolean;
}

export function LeaseDetailView({
  cuid,
  luid,
  lease,
  error,
  isLoading,
  permissions,
  previewHtml,
  responseData,
  canSendForSignature,
  canManuallyActivate,
  canDecideRenewalRequest,
  isActiveStatus,
  showPreviewModal,
  isLoadingPreview,
  isReadOnlyStatus,
  showSignatureModal,
  isChangesModalOpen,
  isSendingSignature,
  setShowPreviewModal,
  setShowSignatureModal,
  isPendingSignatureStatus,
  showManualActivationModal,
  setShowManualActivationModal,
  showTerminateModal,
  setShowTerminateModal,
  showCancelSignatureModal,
  setShowCancelSignatureModal,
  showRenewalConfirmationModal,
  setShowRenewalConfirmationModal,
  canRenewLease,
  canEditLease,
  canDeleteLease,
  handleDeleteLease,
  isDeleteLoading,
  tabItems,
  requestedTab,
  handleTabChange,
  overdueSummary,
  handleViewOverduePayments,
  handleBack,
  handleViewChanges,
  closeChangesModal,
  handleApproveChanges,
  handleRejectChanges,
  handleModalSuccess,
  handleSendForSignature,
  handlePreviewLease,
  handleGeneratePreview,
  handleManualActivation,
  handleTerminateLease,
  handleCancelSignatureRequest,
  isManualActivationLoading,
  isTerminateLoading,
  isCancelSignatureLoading,
  isApproveLoading,
  isRejectLoading,
  offboardingStatus,
  handleApproveVacateRequest,
  handleRejectVacateRequest,
  isVacateDecisionLoading,
  handleApproveRenewalRequest,
  handleRejectRenewalRequest,
  isRenewalDecisionLoading,
}: LeaseDetailViewProps) {
  const { hasFeature, showUpgradeModal } = useEntitlements();
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");

  const [showVacateReviewModal, setShowVacateReviewModal] = useState(false);
  const [showRenewalReviewModal, setShowRenewalReviewModal] = useState(false);
  const vacateRequest = lease?.vacateRequest ?? null;
  const renewalRequest = lease?.renewalRequest ?? null;
  const showRenewalRequestReview =
    renewalRequest?.status === "pending" && canDecideRenewalRequest;
  const isTerminatedStatus = lease?.status === LeaseStatusEnum.TERMINATED;
  const daysUntilExpiry = (lease as any)?.daysUntilExpiry ?? null;
  const isExpiringSoon = (lease as any)?.isExpiringSoon ?? false;
  const isInGracePeriod = (lease as any)?.isInGracePeriod ?? false;
  const gracePeriodDaysRemaining =
    (lease as any)?.expiryGracePeriodDaysRemaining ?? 0;

  if (isLoading) {
    return <Loading description={t("fetchingDetails")} />;
  }

  if (error || !lease) {
    return (
      <div className="page property-show">
        <div className="error-message">
          <h2>Error Loading Lease Details</h2>
          <p>Unable to load lease data. Please try again.</p>
        </div>
      </div>
    );
  }

  const leaseHeaderActions = (
    <Button
      className="btn btn-outline"
      label={t("previewLease")}
      icon={<Icon name="bx-file" className="warning" />}
      onClick={handlePreviewLease}
    />
  );

  const quickActions = [
    {
      icon: "bx-send",
      label: t("sendForSignature"),
      variant: "primary" as const,
      visible: canSendForSignature,
      onClick: () => {
        if (!hasFeature("eSignature")) {
          showUpgradeModal(
            "E-Signature is not included in your current plan. Upgrade to send leases for digital signature."
          );
          return;
        }
        setShowSignatureModal(true);
      },
    },
    {
      icon: "bx-check-circle",
      label: t("manuallyActivate"),
      variant: "primary" as const,
      visible: canManuallyActivate,
      onClick: () => setShowManualActivationModal(true),
    },
    {
      icon: "bx-x-circle",
      label: t("cancelSignature"),
      variant: "danger" as const,
      visible: isPendingSignatureStatus && permissions.isManagerOrAbove,
      onClick: () => setShowCancelSignatureModal(true),
    },
    {
      icon: "bx-refresh",
      label: t("renewLease"),
      variant: "primary" as const,
      visible: isActiveStatus && canRenewLease,
      onClick: () => setShowRenewalConfirmationModal(true),
    },
    {
      icon: "bx-error-circle",
      label: t("terminateLease"),
      variant: "danger" as const,
      visible: isActiveStatus && permissions.isManagerOrAbove,
      onClick: () => setShowTerminateModal(true),
    },
    {
      icon: "bx-copy",
      label: t("duplicateLease"),
      visible:
        !isReadOnlyStatus &&
        !isPendingSignatureStatus &&
        permissions.isManagerOrAbove,
      href: `/leases/${cuid}/new?duplicate=${luid}`,
    },
    {
      icon: "bx-trash",
      label: t("deleteLease.action"),
      variant: "danger" as const,
      visible: canDeleteLease,
      disabled: isDeleteLoading,
      onClick: handleDeleteLease,
    },
    {
      icon: "bx-message",
      label: t("sendMessage"),
      visible: false,
      onClick: () => {},
    },
    {
      icon: "bx-wrench",
      label: t("createMR"),
      visible: false,
      onClick: () => {},
    },
    {
      icon: "bx-calendar",
      label: t("scheduleInspection"),
      visible: false,
      onClick: () => {},
    },
  ];

  return (
    <div className="page lease-show">
      <PageHeader
        title=""
        subtitle=""
        withBreadcrumb={true}
        headerBtn={
          <div className="flex-row gap-xs">
            {canEditLease && lease && (
              <Link
                href={
                  lease.status === "draft_renewal"
                    ? `/leases/${cuid}/${luid}/renew`
                    : `/leases/${cuid}/${luid}/edit`
                }
                className="btn btn-outline"
              >
                <Icon name="bx-edit" />
                {tc("edit")}
              </Link>
            )}
            <Button
              className="btn btn-default"
              label={tc("back")}
              icon={<Icon name="bx-arrow-back" />}
              onClick={handleBack}
            />
          </div>
        }
      />

      {responseData?.lease?.pendingChangesPreview ? (
        <PendingChangesBanner
          entityType={"lease"}
          pendingChanges={responseData.lease.pendingChangesPreview}
          onViewChanges={handleViewChanges}
        />
      ) : (
        lease &&
        responseData && (
          <LeaseHeader
            luid={lease.leaseNumber}
            status={lease.status}
            propertyName={responseData.property?.name}
            propertyAddress={
              lease.property?.address?.fullAddress ||
              responseData.property?.address?.fullAddress ||
              "N/A"
            }
            actions={leaseHeaderActions}
            isExpiringSoon={isExpiringSoon}
            isInGracePeriod={isInGracePeriod}
            gracePeriodDaysRemaining={gracePeriodDaysRemaining}
            daysUntilExpiry={daysUntilExpiry}
          />
        )
      )}

      {lease && lease.duration?.startDate && lease.fees && (
        <LeaseOverviewCards
          startDate={lease.duration.startDate.toLocaleString()}
          endDate={
            (isTerminatedStatus && lease.duration.terminationDate
              ? lease.duration.terminationDate
              : lease.duration.endDate
            )?.toLocaleString() || "N/A"
          }
          isTerminated={isTerminatedStatus}
          rentAmount={lease.fees.rentAmount}
          securityDeposit={lease.fees.securityDeposit}
          currency={lease.fees.currency}
          rentDueDay={lease.fees.rentDueDay}
          annualRentAmount={
            lease.fees.paymentFrequency === "annual"
              ? lease.fees.annualRentAmount
              : undefined
          }
          isExpiringSoon={isExpiringSoon}
          daysUntilExpiry={daysUntilExpiry}
        />
      )}

      {/* ── Overdue payments banner ────────────────────────────────── */}
      {overdueSummary && (
        <Banner
          type="error"
          icon="bx-error-circle"
          title={t("overduePaymentBanner.title", {
            count: overdueSummary.count,
          })}
          description={t("overduePaymentBanner.description", {
            count: overdueSummary.count,
            amount: formatCurrency(
              overdueSummary.totalAmount,
              overdueSummary.currency || lease.fees?.currency
            ),
            date: formatDate(overdueSummary.oldestDueDate, {
              displayFormat: "shortMonth",
            }),
          })}
          actions={[
            {
              label: t("overduePaymentBanner.viewPayments"),
              onClick: handleViewOverduePayments,
              variant: "primary",
            },
          ]}
        />
      )}

      {/* ── Pending vacate request banner ──────────────────────────── */}
      {vacateRequest?.status === "pending" && lease && (
        <Banner
          type="warning"
          title={`Vacate Request from ${lease.tenant?.fullname || "Tenant"}`}
          icon="bx-log-out"
          description={
            <>
              Tenant requested to vacate by{" "}
              {formatDate(vacateRequest.requestedMoveOutDate, {
                displayFormat: "shortMonth",
              })}
              . Reason: &ldquo;{vacateRequest.reason}&rdquo; | Submitted:{" "}
              {formatDate(vacateRequest.submittedAt, {
                displayFormat: "shortMonth",
              })}
            </>
          }
          actions={[
            {
              label: "Review Request",
              onClick: () => setShowVacateReviewModal(true),
              variant: "primary",
            },
          ]}
        />
      )}

      {/* ── Pending renewal request banner ─────────────────────────── */}
      {showRenewalRequestReview && renewalRequest && (
        <Banner
          type="info"
          title={t("renewalRequestBanner.title", {
            tenant: lease.tenant?.fullname || "Tenant",
          })}
          icon="bx-refresh"
          description={t(
            renewalRequest.holdUntil
              ? "renewalRequestBanner.descriptionWithHold"
              : "renewalRequestBanner.description",
            {
              term: t("modals.renewalReview.termMonths", {
                count: renewalRequest.requestedTermMonths,
              }),
              date: formatDate(renewalRequest.submittedAt, {
                displayFormat: "shortMonth",
              }),
              holdUntil: renewalRequest.holdUntil
                ? formatDate(renewalRequest.holdUntil, {
                    displayFormat: "shortMonth",
                  })
                : "",
            }
          )}
          actions={[
            {
              label: t("renewalRequestBanner.review"),
              onClick: () => setShowRenewalReviewModal(true),
              variant: "primary",
            },
          ]}
        />
      )}

      {isTerminatedStatus && offboardingStatus && (
        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: "Offboarding Progress" }} />
            <PanelContent>
              <Timeline
                ariaLabel="Offboarding progress"
                items={[
                  {
                    title: "Lease terminated",
                    date: offboardingStatus.terminationDate
                      ? formatDate(offboardingStatus.terminationDate, {
                          displayFormat: "shortMonth",
                        })
                      : "Pending",
                    completed: offboardingStatus.leaseTerminated,
                  },
                  {
                    title: "Future payments cancelled",
                    date: offboardingStatus.paymentsCancelled
                      ? "Completed"
                      : "Pending",
                    completed: offboardingStatus.paymentsCancelled,
                  },
                  {
                    title: "Termination email sent",
                    date: offboardingStatus.notificationSent
                      ? "Sent"
                      : "Pending",
                    completed: offboardingStatus.notificationSent,
                  },
                  {
                    title: "Move-out inspection",
                    date: offboardingStatus.inspectionScheduledDate
                      ? formatDate(offboardingStatus.inspectionScheduledDate, {
                          displayFormat: "shortMonth",
                        })
                      : "Pending",
                    completed:
                      offboardingStatus.inspectionStatus === "completed",
                    desc: offboardingStatus.inspectionStatus
                      ? `Status: ${offboardingStatus.inspectionStatus}`
                      : undefined,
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
                      offboardingStatus.depositRefundStatus === "refunded" ||
                      offboardingStatus.depositRefundStatus ===
                        "not_applicable",
                  },
                  {
                    title: "Tenant deactivation",
                    date: offboardingStatus.tenantDeactivated
                      ? "Deactivated"
                      : "Pending",
                    completed: offboardingStatus.tenantDeactivated,
                  },
                ]}
              />
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      )}

      <SidebarLayout
        sidebar={
          responseData && lease ? (
            <LeaseSidebar
              timeline={responseData.timeline}
              leaseStatus={lease.status}
              renewalNoticeDays={lease.renewalOptions?.noticePeriodDays}
              quickActions={quickActions}
            />
          ) : null
        }
      >
        <PanelsWrapper>
          <Panel>
            <PanelContent>
              <TabContainer
                variant="profile"
                tabItems={tabItems}
                defaultTab="property"
                requestedTab={requestedTab}
                onChange={handleTabChange}
                scrollOnChange={false}
              />
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </SidebarLayout>

      {lease && (
        <>
          <SendForSignatureModal
            isOpen={showSignatureModal}
            onClose={() => setShowSignatureModal(false)}
            onConfirm={handleSendForSignature}
            tenantName={lease.tenant?.fullname || ""}
            coTenants={lease.coTenants || []}
            isLoading={isSendingSignature}
          />

          <ManualActivationModal
            isOpen={showManualActivationModal}
            onClose={() => setShowManualActivationModal(false)}
            onConfirm={handleManualActivation}
            tenantName={lease.tenant?.fullname || "Tenant"}
            isLoading={isManualActivationLoading}
          />

          <TerminateLeaseModal
            isOpen={showTerminateModal}
            onClose={() => setShowTerminateModal(false)}
            onConfirm={handleTerminateLease}
            leaseStartDate={
              lease.duration?.startDate
                ? toDateInputString(lease.duration.startDate)
                : ""
            }
            leaseEndDate={
              lease.duration?.endDate
                ? toDateInputString(lease.duration.endDate)
                : ""
            }
            securityDeposit={lease.fees?.securityDeposit || 0}
            currency={lease.fees?.currency}
            isLoading={isTerminateLoading}
          />

          <Modal
            isOpen={showCancelSignatureModal}
            onClose={() => setShowCancelSignatureModal(false)}
            size="small"
          >
            <Modal.Header
              title={t("modals.cancelSignatureTitle")}
              onClose={() => setShowCancelSignatureModal(false)}
            />
            <Modal.Content>
              <div className="modal-notice">
                <Icon name="bx-info-circle" />
                <p>{t("modals.cancelSignatureDesc")}</p>
              </div>
            </Modal.Content>
            <Modal.Footer>
              <Button
                type="button"
                label={t("modals.keepRequest")}
                className="btn-default"
                onClick={() => setShowCancelSignatureModal(false)}
                icon={<Icon name="bx-x" />}
                disabled={isCancelSignatureLoading}
              />
              <Button
                type="button"
                className="btn-danger"
                label={
                  isCancelSignatureLoading
                    ? "Cancelling..."
                    : t("modals.yesCancel")
                }
                icon={
                  <i
                    className={
                      isCancelSignatureLoading
                        ? "bx bx-loader-alt bx-spin"
                        : "bx bx-check"
                    }
                  ></i>
                }
                onClick={handleCancelSignatureRequest}
                disabled={isCancelSignatureLoading}
              />
            </Modal.Footer>
          </Modal>
        </>
      )}

      <LeasePreviewModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        html={previewHtml}
        isLoading={isLoadingPreview}
        onGeneratePreview={handleGeneratePreview}
      />

      {responseData?.lease?.pendingChangesPreview && lease && (
        <PendingChangesReviewModal
          visible={isChangesModalOpen}
          entityType="lease"
          entity={lease}
          pendingChanges={responseData.lease.pendingChangesPreview}
          onSuccess={handleModalSuccess}
          onCancel={closeChangesModal}
          onApprove={handleApproveChanges}
          onReject={handleRejectChanges}
          isLoading={isApproveLoading || isRejectLoading}
        />
      )}

      <RenewalConfirmationModal
        isOpen={showRenewalConfirmationModal}
        onClose={() => setShowRenewalConfirmationModal(false)}
        renewalMetadata={responseData?.renewalMetadata}
        cuid={cuid}
        luid={luid}
        canRenewLease={canRenewLease}
      />

      {vacateRequest && lease && (
        <VacateReviewModal
          isOpen={showVacateReviewModal}
          onClose={() => setShowVacateReviewModal(false)}
          vacateRequest={vacateRequest}
          leaseNumber={lease.leaseNumber}
          propertyAddress={
            lease.property?.address?.fullAddress ||
            responseData?.property?.address?.fullAddress ||
            "N/A"
          }
          tenantName={lease.tenant?.fullname || "Tenant"}
          isLoading={isVacateDecisionLoading}
          onApprove={async (data) => {
            await handleApproveVacateRequest(data);
          }}
          onReject={async (data) => {
            await handleRejectVacateRequest(data);
          }}
        />
      )}

      {showRenewalRequestReview && renewalRequest && (
        <RenewalRequestReviewModal
          isOpen={showRenewalReviewModal}
          onClose={() => setShowRenewalReviewModal(false)}
          renewalRequest={renewalRequest}
          currentEndDate={lease.duration?.endDate}
          leaseNumber={lease.leaseNumber}
          propertyAddress={
            lease.property?.address?.fullAddress ||
            responseData?.property?.address?.fullAddress ||
            "N/A"
          }
          tenantName={lease.tenant?.fullname || "Tenant"}
          isLoading={isRenewalDecisionLoading}
          onApprove={handleApproveRenewalRequest}
          onReject={handleRejectRenewalRequest}
        />
      )}
    </div>
  );
}
