import Image from "next/image";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { Timeline } from "@components/Timeline";
import { PageHeader } from "@components/PageElements";
import { centsToDollars } from "@utils/currencyMapper";
import { formatCurrency, formatDate } from "@utils/index";
import { PaymentRecord } from "@interfaces/payment.interface";
import { buildPaymentTimeline } from "@utils/timelineBuilders";
import { AccessRestricted } from "@components/AccessRestricted";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { IUnifiedPermissions } from "@interfaces/permission.interface";
import { SRPayVendorModal } from "@components/ServiceRequest/SRPayVendorModal";
import {
  getPendingRefundAmount,
  getRefundDetails,
} from "@utils/paymentHelpers";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Checkbox,
  Button,
} from "@components/FormElements";

import {
  formatPaymentType,
  getStatusVariant,
  MONTH_NAMES,
} from "../hook/usePaymentDetailLogic";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  acss_debit: "Bank Debit (ACSS)",
  us_bank_account: "Bank Transfer (ACH)",
  card: "Credit/Debit Card",
  bank_transfer: "Bank Transfer",
  sepa_debit: "SEPA Direct Debit",
  bacs_debit: "BACS Direct Debit",
  online: "Online Payment",
  check: "Check",
  cash: "Cash",
  other: "Other",
};

interface PaymentDetailViewProps {
  cuid: string;
  payment: PaymentRecord | null;
  isLoading: boolean;
  permission: IUnifiedPermissions;
  isCancelling: boolean;
  isRefunding: boolean;
  showCancelConfirm: boolean;
  showRefundForm: boolean;
  refundAmount: string;
  refundReason: string;
  breadcrumbItems: { title: string; href?: string }[];
  canCancel: boolean | null | undefined;
  canRefund: boolean | null | undefined;
  canDownloadReceipt: boolean;
  totalAmount: number;
  handleBack: () => void;
  handleCancelPayment: () => void;
  handleRefundPayment: () => void;
  handleDownloadReceipt: () => void;
  setShowCancelConfirm: (v: boolean) => void;
  setShowRefundForm: (v: boolean) => void;
  setRefundAmount: (v: string) => void;
  setRefundReason: (v: string) => void;
  canPayVendor: boolean;
  isPayVendorLocked: boolean;
  handleOpenPayVendor: () => void;
  isPayingVendor: boolean;
  showPayVendorModal: boolean;
  setShowPayVendorModal: (v: boolean) => void;
  handlePayVendor: () => void;
  canReleaseDeposit: boolean | null | undefined;
  isReleasingDeposit: boolean;
  showReleaseForm: boolean;
  setShowReleaseForm: (v: boolean) => void;
  releaseReason: string;
  setReleaseReason: (v: string) => void;
  isManualRelease: boolean;
  setIsManualRelease: (v: boolean) => void;
  handleReleaseDeposit: () => void;
  canReview: boolean | null | undefined;
  isReviewing: boolean;
  showReviewForm: boolean;
  setShowReviewForm: (v: boolean) => void;
  reviewNotes: string;
  setReviewNotes: (v: string) => void;
  handleReviewPayment: (decision?: "approve" | "reject") => void;
  isTenantProofReview?: boolean;
  cancelReason: string;
  setCancelReason: (v: string) => void;
  isVoidingManualPayment: boolean;
  alreadyRefundedAmount: number;
  refundableAmount: number;
  isPartiallyRefunded: boolean;
  vendorReversalRequired: boolean;
  handleConfirmVendorReversal: () => void;
  handleCancelVendorReversal: () => void;
  resetRefundForm: () => void;
}

export function PaymentDetailView({
  cuid,
  payment,
  isLoading,
  permission,
  isCancelling,
  isRefunding,
  showCancelConfirm,
  showRefundForm,
  refundAmount,
  refundReason,
  breadcrumbItems,
  canCancel,
  canRefund,
  canDownloadReceipt,
  totalAmount,
  handleBack,
  handleCancelPayment,
  handleRefundPayment,
  handleDownloadReceipt,
  setShowCancelConfirm,
  setShowRefundForm,
  setRefundAmount,
  setRefundReason,
  canPayVendor,
  isPayVendorLocked,
  handleOpenPayVendor,
  isPayingVendor,
  showPayVendorModal,
  setShowPayVendorModal,
  handlePayVendor,
  canReleaseDeposit,
  isReleasingDeposit,
  showReleaseForm,
  setShowReleaseForm,
  releaseReason,
  setReleaseReason,
  isManualRelease,
  setIsManualRelease,
  handleReleaseDeposit,
  canReview,
  isReviewing,
  showReviewForm,
  setShowReviewForm,
  reviewNotes,
  setReviewNotes,
  handleReviewPayment,
  isTenantProofReview = false,
  cancelReason,
  setCancelReason,
  isVoidingManualPayment,
  alreadyRefundedAmount,
  refundableAmount,
  isPartiallyRefunded,
  vendorReversalRequired,
  handleConfirmVendorReversal,
  handleCancelVendorReversal,
  resetRefundForm,
}: PaymentDetailViewProps) {
  const t = useTranslations("payments");
  // The service request link only works when the plan includes service requests
  const hasServiceRequests = useEntitlements().hasFeature(
    "maintenanceRequestService"
  );
  const tc = useTranslations("common.actions");
  const timelineItems = payment ? buildPaymentTimeline(payment) : [];
  const isMutating =
    isCancelling ||
    isRefunding ||
    isReleasingDeposit ||
    isReviewing ||
    isPayingVendor;

  if (!permission.canViewPayments()) {
    return (
      <div className="page-container">
        <AccessRestricted reason="permission" />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="page-container">
        <Loading size="regular" description={t("loadingDetails")} />
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="page-container">
        <PageHeader
          title={t("paymentNotFound")}
          withBreadcrumb={true}
          breadcrumbItems={[
            { title: "Dashboard", href: "/dashboard" },
            { title: t("pageTitle"), href: `/payments/${cuid}` },
            { title: t("paymentNotFound") },
          ]}
          headerBtn={
            <Button
              label={t("backToPayments")}
              className="btn btn-default"
              onClick={handleBack}
              icon={<Icon name="bx-arrow-back" />}
            />
          }
        />
      </div>
    );
  }

  const refundDetails = getRefundDetails(payment);

  return (
    <div className="page-container">
      <div className="page payment-detail-page">
        <PageHeader
          title={`Invoice ${payment.invoiceNumber}`}
          subtitle={
            [
              payment.period
                ? `${MONTH_NAMES[payment.period.month - 1]} ${payment.period.year}`
                : null,
              payment.leaseInfo?.unitNumber
                ? `Unit ${payment.leaseInfo.unitNumber}`
                : null,
            ]
              .filter(Boolean)
              .join(" · ") || undefined
          }
          withBreadcrumb={true}
          breadcrumbItems={breadcrumbItems}
          headerBtn={
            <div className="flex-row gap-sm">
              {canRefund && !showRefundForm && !showCancelConfirm && (
                <Button
                  label={t("detail.refundPayment")}
                  className="btn btn-warning"
                  onClick={() => setShowRefundForm(true)}
                  icon={<Icon name="bx-revision" />}
                  disabled={isMutating}
                />
              )}
              {canReleaseDeposit && !showReleaseForm && !showCancelConfirm && (
                <Button
                  label="Release Deposit Refund"
                  className="btn btn-warning"
                  onClick={() => setShowReleaseForm(true)}
                  icon={<Icon name="bx-export" />}
                  disabled={isMutating}
                />
              )}
              {canReview && !showReviewForm && !showCancelConfirm && (
                <Button
                  label={
                    isTenantProofReview
                      ? t("detail.proof.reviewProof")
                      : "Review & Confirm"
                  }
                  className="btn btn-primary"
                  onClick={() => setShowReviewForm(true)}
                  icon={<Icon name="bx-check-shield" />}
                  disabled={isMutating}
                />
              )}
              {canCancel && !showCancelConfirm && !showRefundForm && (
                <Button
                  label={
                    isVoidingManualPayment
                      ? t("detail.voidPayment")
                      : t("detail.cancelPayment")
                  }
                  className="btn btn-danger"
                  onClick={() => setShowCancelConfirm(true)}
                  icon={<Icon name="bx-x-circle" />}
                  disabled={isMutating}
                />
              )}
              {showCancelConfirm && !isVoidingManualPayment && (
                <>
                  <Button
                    label={t("detail.confirmCancel")}
                    className="btn btn-danger"
                    onClick={handleCancelPayment}
                    disabled={isCancelling}
                    loading={isCancelling}
                    loadingText="Cancelling..."
                    icon={<Icon name="bx-check" />}
                  />
                  <Button
                    label="Keep"
                    className="btn btn-default"
                    onClick={() => setShowCancelConfirm(false)}
                    disabled={isCancelling}
                    icon={<Icon name="bx-x" />}
                  />
                </>
              )}
              <Button
                label={t("downloadReceipt")}
                className="btn btn-primary"
                onClick={handleDownloadReceipt}
                icon={<Icon name="bx-download" />}
                disabled={!canDownloadReceipt || isMutating}
              />
              <Button
                label={t("backToPayments")}
                className="btn btn-default"
                onClick={handleBack}
                icon={<Icon name="bx-arrow-back" />}
                disabled={isMutating}
              />
            </div>
          }
        />

        {payment?.managerReviewRequired && (
          <div className="flex-row">
            <div className="alert alert--warning">
              <Icon name="bx-info-circle" />
              <span>
                {isTenantProofReview
                  ? t("detail.proof.reviewNeeded")
                  : "This payment was recorded by a staff member and requires manager review before it is confirmed."}
              </span>
            </div>
          </div>
        )}

        {/* The tenant's proof of an offline payment; the receipt is in the summary below */}
        {payment?.tenantProof && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: t("detail.proof.title") }} />
                <PanelContent>
                  <div className="detail-grid">
                    {(
                      [
                        [
                          "paidAt",
                          formatDate(payment.tenantProof.paidAt, {
                            displayFormat: "shortMonth",
                          }),
                        ],
                        ["bankName", payment.tenantProof.bankName],
                        ["senderName", payment.tenantProof.senderName],
                        ["reference", payment.tenantProof.reference],
                        [
                          "submittedAt",
                          formatDate(payment.tenantProof.submittedAt, {
                            displayFormat: "shortMonth",
                          }),
                        ],
                      ] as const
                    ).map(([field, value]) => (
                      <div className="detail-row" key={field}>
                        <span className="detail-label">
                          {t(`detail.proof.${field}`)}
                        </span>
                        <span className="detail-value">{value}</span>
                      </div>
                    ))}
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}

        {showCancelConfirm && isVoidingManualPayment && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader
                  header={{ title: t("detail.voidManualPayment") }}
                />
                <PanelContent>
                  <div className="resource-form">
                    <p className="text-muted">{t("detail.voidDescription")}</p>
                    <FormField>
                      <FormLabel
                        htmlFor="cancelReason"
                        label={t("detail.voidReason")}
                        required
                      />
                      <TextArea
                        id="cancelReason"
                        name="cancelReason"
                        placeholder={t("detail.voidReasonPlaceholder")}
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        rows={3}
                        maxLength={500}
                        disabled={isCancelling}
                      />
                    </FormField>
                    <div className="flex-row gap-sm">
                      <Button
                        label={t("detail.voidPayment")}
                        className="btn btn-danger"
                        onClick={handleCancelPayment}
                        disabled={isCancelling || !cancelReason.trim()}
                        loading={isCancelling}
                        loadingText={t("detail.voiding")}
                        icon={<Icon name="bx-check" />}
                      />
                      <Button
                        label={t("detail.keepPayment")}
                        className="btn btn-default"
                        onClick={() => {
                          setShowCancelConfirm(false);
                          setCancelReason("");
                        }}
                        disabled={isCancelling}
                        icon={<Icon name="bx-x" />}
                      />
                    </div>
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}

        {showRefundForm && payment && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: t("detail.processRefund") }} />
                <PanelContent>
                  <div className="resource-form">
                    {alreadyRefundedAmount > 0 && (
                      <p className="text-muted">
                        {t("detail.alreadyRefunded", {
                          refunded: formatCurrency(
                            alreadyRefundedAmount,
                            payment.currency
                          ),
                          total: formatCurrency(
                            payment.baseAmount,
                            payment.currency
                          ),
                        })}
                      </p>
                    )}
                    <FormField>
                      <FormLabel
                        htmlFor="refundAmount"
                        label="Refund Amount (optional)"
                      />
                      <FormInput
                        id="refundAmount"
                        name="refundAmount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        max={centsToDollars(refundableAmount)}
                        placeholder={t("detail.refundAmountPlaceholder", {
                          amount: formatCurrency(
                            refundableAmount,
                            payment.currency
                          ),
                        })}
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        disabled={isRefunding || vendorReversalRequired}
                      />
                      <small className="field-hint">
                        {t("detail.refundableHint", {
                          amount: formatCurrency(
                            refundableAmount,
                            payment.currency
                          ),
                        })}
                      </small>
                    </FormField>
                    <FormField>
                      <FormLabel
                        htmlFor="refundReason"
                        label="Reason (optional)"
                      />
                      <TextArea
                        id="refundReason"
                        name="refundReason"
                        placeholder="Enter reason for refund..."
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        rows={3}
                        disabled={isRefunding || vendorReversalRequired}
                      />
                    </FormField>
                    {vendorReversalRequired ? (
                      <Banner
                        type="warning"
                        icon="bx-error"
                        title={t("detail.vendorReversalTitle")}
                        description={t("detail.vendorReversalDescription")}
                        actions={[
                          {
                            label: t("detail.vendorReversalConfirm"),
                            onClick: handleConfirmVendorReversal,
                            variant: "primary",
                            loading: isRefunding,
                            disabled: isRefunding,
                          },
                          {
                            label: t("detail.vendorReversalBack"),
                            onClick: handleCancelVendorReversal,
                            variant: "outline",
                            disabled: isRefunding,
                          },
                        ]}
                      />
                    ) : (
                      <div className="flex-row gap-sm">
                        <Button
                          label={t("detail.confirmRefund")}
                          className="btn btn-danger"
                          onClick={handleRefundPayment}
                          disabled={isRefunding}
                          loading={isRefunding}
                          loadingText="Processing..."
                          icon={<Icon name="bx-check" />}
                        />
                        <Button
                          label={tc("cancel")}
                          className="btn btn-default"
                          onClick={resetRefundForm}
                          disabled={isRefunding}
                          icon={<Icon name="bx-x" />}
                        />
                      </div>
                    )}
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}

        {showReleaseForm && payment && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: "Release Deposit Refund" }} />
                <PanelContent>
                  <div className="resource-form">
                    <p className="text-muted">
                      Amount to refund:{" "}
                      {formatCurrency(
                        getPendingRefundAmount(payment),
                        payment.currency
                      )}
                    </p>
                    <FormField>
                      <FormLabel
                        htmlFor="releaseReason"
                        label="Reason (optional)"
                      />
                      <TextArea
                        id="releaseReason"
                        name="releaseReason"
                        placeholder="Enter reason for releasing deposit..."
                        value={releaseReason}
                        onChange={(e) => setReleaseReason(e.target.value)}
                        rows={3}
                        disabled={isReleasingDeposit}
                      />
                    </FormField>
                    <FormField>
                      <Checkbox
                        id="isManualRelease"
                        name="isManualRelease"
                        checked={isManualRelease}
                        onChange={(e) => setIsManualRelease(e.target.checked)}
                        disabled={isReleasingDeposit}
                        label="Refund was processed outside the app (cash, bank transfer, etc.)"
                      />
                      {isManualRelease && (
                        <p className="form-help-text">
                          No online transaction will be created. This records
                          the refund in the system only.
                        </p>
                      )}
                    </FormField>
                    <div className="flex-row gap-sm">
                      <Button
                        label="Release Refund"
                        className="btn btn-danger"
                        onClick={handleReleaseDeposit}
                        disabled={isReleasingDeposit}
                        loading={isReleasingDeposit}
                        loadingText="Releasing..."
                        icon={<Icon name="bx-check" />}
                      />
                      <Button
                        label={tc("cancel")}
                        className="btn btn-default"
                        onClick={() => {
                          setShowReleaseForm(false);
                          setReleaseReason("");
                          setIsManualRelease(false);
                        }}
                        disabled={isReleasingDeposit}
                        icon={<Icon name="bx-x" />}
                      />
                    </div>
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}

        {showReviewForm && payment && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader
                  header={{
                    title: isTenantProofReview
                      ? t("detail.proof.reviewProof")
                      : "Review & Confirm Payment",
                  }}
                />
                <PanelContent>
                  <div className="resource-form">
                    {isTenantProofReview && (
                      <p className="text-muted">
                        {t("detail.proof.reviewHint")}
                      </p>
                    )}
                    <FormField>
                      <FormLabel
                        htmlFor="reviewNotes"
                        label={
                          isTenantProofReview
                            ? t("detail.proof.notesLabel")
                            : "Notes (optional)"
                        }
                      />
                      <TextArea
                        id="reviewNotes"
                        name="reviewNotes"
                        placeholder="Enter any notes about this review..."
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        rows={3}
                        disabled={isReviewing}
                      />
                    </FormField>
                    <div className="flex-row gap-sm">
                      <Button
                        label={
                          isTenantProofReview
                            ? t("detail.proof.approve")
                            : "Confirm Payment"
                        }
                        className="btn btn-primary"
                        onClick={() => handleReviewPayment("approve")}
                        disabled={isReviewing}
                        loading={isReviewing}
                        loadingText="Confirming..."
                        icon={<Icon name="bx-check" />}
                      />
                      {isTenantProofReview && (
                        <Button
                          label={t("detail.proof.reject")}
                          className="btn btn-danger"
                          onClick={() => handleReviewPayment("reject")}
                          // The tenant is told why, so a reason is required
                          disabled={isReviewing || !reviewNotes.trim()}
                          icon={<Icon name="bx-x-circle" />}
                        />
                      )}
                      <Button
                        label={tc("cancel")}
                        className="btn btn-default"
                        onClick={() => {
                          setShowReviewForm(false);
                          setReviewNotes("");
                        }}
                        disabled={isReviewing}
                        icon={<Icon name="bx-x" />}
                      />
                    </div>
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}

        <div className="flex-row">
          <PanelsWrapper>
            {/* Payment Summary */}
            <Panel variant="alt-2">
              <PanelHeader header={{ title: t("detail.paymentSummary") }} />
              <PanelContent>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-label">{t("table.status")}</span>
                    <span className="flex-col space-y-1">
                      <span
                        className={`status ${getStatusVariant(payment.status)}`}
                      >
                        {payment.status}
                      </span>
                      {isPartiallyRefunded && (
                        <StatusBadge status="warning">
                          {t("badges.partiallyRefunded")}
                        </StatusBadge>
                      )}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">
                      {t("detail.invoiceNumber")}
                    </span>
                    <span className="detail-value">
                      {payment.invoiceNumber}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">
                      {t("detail.paymentType")}
                    </span>
                    <span className="detail-value">
                      {formatPaymentType(payment.paymentType)}
                    </span>
                  </div>
                  {(payment.stripePaymentMethodType ||
                    payment.paymentMethod) && (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("detail.paymentMethod")}
                      </span>
                      <span className="detail-value">
                        {PAYMENT_METHOD_LABELS[
                          payment.stripePaymentMethodType ||
                            payment.paymentMethod ||
                            ""
                        ] || payment.paymentMethod}
                      </span>
                    </div>
                  )}
                  {payment.period && (
                    <div className="detail-row">
                      <span className="detail-label">{t("detail.period")}</span>
                      <span className="detail-value">
                        {MONTH_NAMES[payment.period.month - 1]}{" "}
                        {payment.period.year}
                      </span>
                    </div>
                  )}
                  <div className="detail-row">
                    <span className="detail-label">{t("detail.dueDate")}</span>
                    <span className="detail-value">
                      {payment.dueDate
                        ? formatDate(payment.dueDate, {
                            displayFormat: "shortMonth",
                          })
                        : "-"}
                    </span>
                  </div>
                  {payment.chargedAt && (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("detail.chargedOn")}
                      </span>
                      <span className="detail-value">
                        {formatDate(payment.chargedAt, {
                          displayFormat: "shortMonth",
                        })}
                      </span>
                    </div>
                  )}
                  {payment.paidAt && (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("detail.paidDate")}
                      </span>
                      <span className="detail-value">
                        {formatDate(payment.paidAt, {
                          displayFormat: "shortMonth",
                        })}
                      </span>
                    </div>
                  )}
                  {payment.gatewayPaymentId && (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("detail.transactionId")}
                      </span>
                      <span className="detail-value detail-value--mono">
                        {payment.gatewayPaymentId}
                      </span>
                    </div>
                  )}
                  {payment.receipt?.url && (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("detail.receipt")}
                      </span>
                      <span className="detail-value">
                        <Link
                          href={payment.receipt.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="detail-link"
                        >
                          {payment.receipt.filename || t("downloadReceipt")}
                        </Link>
                      </span>
                    </div>
                  )}
                </div>
              </PanelContent>
            </Panel>

            {/* Split Invoice Breakdown */}
            {payment.splitInvoices && payment.splitInvoices.length > 0 && (
              <Panel variant="alt-2">
                <PanelHeader
                  header={{
                    title: `Split Payment (${payment.splitInvoices.length} invoices)`,
                  }}
                />
                <PanelContent>
                  <div className="detail-grid">
                    {payment.splitInvoices.map((split, idx) => (
                      <div key={split.invoiceId || idx} className="detail-row">
                        <span className="detail-label">
                          {split.category === "rent" ? "Rent" : "Fees"}
                        </span>
                        <span className="detail-value">
                          {formatCurrency(split.amount, payment.currency)}
                          <span
                            style={{
                              marginLeft: "8px",
                              display: "inline-block",
                            }}
                          >
                            <StatusBadge
                              status={
                                split.status === "paid"
                                  ? "active"
                                  : split.status === "failed"
                                    ? "error"
                                    : "warning"
                              }
                            >
                              {split.status === "paid"
                                ? "Paid"
                                : split.status === "failed"
                                  ? "Failed"
                                  : "Processing"}
                            </StatusBadge>
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </PanelContent>
              </Panel>
            )}

            {/* Amount Breakdown */}
            <Panel variant="alt-2">
              <PanelHeader header={{ title: t("detail.amount") }} />
              <PanelContent>
                <div className="detail-grid">
                  {payment.lineItems && payment.lineItems.length > 0 ? (
                    payment.lineItems.map((item, idx) => (
                      <div key={idx} className="detail-row">
                        <span className="detail-label">{item.description}</span>
                        <span className="detail-value">
                          {formatCurrency(item.amountInCents, payment.currency)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("detail.baseAmount")}
                      </span>
                      <span className="detail-value">
                        {formatCurrency(payment.baseAmount, payment.currency)}
                      </span>
                    </div>
                  )}
                  <div className="detail-row detail-row--total">
                    <span className="detail-label">{t("detail.total")}</span>
                    <span className="detail-value detail-value--total">
                      {formatCurrency(totalAmount, payment.currency)}
                    </span>
                  </div>
                </div>

                {/* Refund section */}
                {refundDetails.failureReason && (
                  <Banner
                    type="error"
                    icon="bx-error-circle"
                    title={t("detail.refundFailedTitle")}
                    description={refundDetails.failureReason}
                  />
                )}
                {refundDetails.refundedAt && (
                  <div className="refund-section">
                    <div className="refund-header">
                      <Icon name="bx-revision" />
                      <span>{t("detail.refundProcessed")}</span>
                    </div>
                    <div className="detail-grid">
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.refundAmount")}
                        </span>
                        <span className="detail-value">
                          {refundDetails.amount
                            ? formatCurrency(
                                refundDetails.amount,
                                payment.currency
                              )
                            : "-"}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.refundDate")}
                        </span>
                        <span className="detail-value">
                          {formatDate(refundDetails.refundedAt, {
                            displayFormat: "shortMonth",
                          })}
                        </span>
                      </div>
                      {refundDetails.processedAt && (
                        <div className="detail-row">
                          <span className="detail-label">
                            {t("detail.refundReachedTenant")}
                          </span>
                          <span className="detail-value">
                            {formatDate(refundDetails.processedAt, {
                              displayFormat: "shortMonth",
                            })}
                          </span>
                        </div>
                      )}
                      {refundDetails.refundedBy && (
                        <div className="detail-row">
                          <span className="detail-label">Approved By</span>
                          <span className="detail-value">
                            {refundDetails.refundedBy}
                          </span>
                        </div>
                      )}
                      {refundDetails.reason && (
                        <div className="detail-row">
                          <span className="detail-label">
                            {t("detail.refundReason")}
                          </span>
                          <span className="detail-value">
                            {refundDetails.reason}
                          </span>
                        </div>
                      )}
                      {refundDetails.gatewayRefundId && (
                        <div className="detail-row">
                          <span className="detail-label">
                            Transaction Reference
                          </span>
                          <span
                            className="detail-value"
                            style={{
                              fontFamily: "monospace",
                              fontSize: "0.85em",
                            }}
                          >
                            {refundDetails.gatewayRefundId}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </PanelContent>
            </Panel>
            {/* Payout Summary — super admin / finance only */}
            {permission.isSuperAdmin &&
              payment.status === "paid" &&
              (payment.applicationFee ?? 0) > 0 && (
                <Panel variant="alt-2">
                  <PanelHeader
                    header={{ title: t("detail.platformFeeBreakdown") }}
                  />
                  <PanelContent>
                    <div className="detail-grid">
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.tenantCharged")}
                        </span>
                        <span className="detail-value">
                          {formatCurrency(totalAmount, payment.currency)}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.platformFee")}
                        </span>
                        <span className="detail-value payment-amount--deduction">
                          -
                          {formatCurrency(
                            payment.applicationFee!,
                            payment.currency
                          )}
                        </span>
                      </div>
                      <div className="detail-row detail-row--total">
                        <span className="detail-label">
                          {t("detail.pmPayout")}
                        </span>
                        <span className="detail-value detail-value--total">
                          {formatCurrency(
                            totalAmount - (payment.applicationFee ?? 0),
                            payment.currency
                          )}
                        </span>
                      </div>
                    </div>
                  </PanelContent>
                </Panel>
              )}
          </PanelsWrapper>
        </div>

        <div className="flex-row">
          <PanelsWrapper>
            {/* Vendor Payout — only for maintenance payments */}
            {payment.vendorPayout && payment.maintenanceRequestUid ? (
              <Panel variant="alt-2">
                <PanelHeader header={{ title: t("detail.vendorPayout") }} />
                <PanelContent>
                  <div className="detail-grid">
                    <div className="detail-row">
                      <span className="detail-label">{t("detail.vendor")}</span>
                      <span className="detail-value">
                        {payment?.vendorPayout?.vendorName || "-"}
                      </span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("detail.payoutStatus")}
                      </span>
                      <StatusBadge
                        status={
                          payment?.vendorPayout?.status === "paid"
                            ? "active"
                            : payment?.vendorPayout?.status === "processing"
                              ? "in-progress"
                              : "warning"
                        }
                      >
                        {t(
                          payment?.vendorPayout?.status === "paid" ||
                            payment?.vendorPayout?.status === "processing"
                            ? `payoutStatus.${payment.vendorPayout.status}`
                            : "payoutStatus.pending"
                        )}
                      </StatusBadge>
                    </div>
                    {payment?.vendorPayout?.invoiceAmount != null && (
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.invoiceAmount")}
                        </span>
                        <span className="detail-value">
                          {formatCurrency(
                            payment.vendorPayout.invoiceAmount,
                            payment.vendorPayout.invoiceCurrency ||
                              payment.currency
                          )}
                        </span>
                      </div>
                    )}
                    {payment?.vendorPayout?.paidAt && (
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.paidOn")}
                        </span>
                        <span className="detail-value">
                          {formatDate(payment.vendorPayout.paidAt, {
                            displayFormat: "shortMonth",
                          })}
                        </span>
                      </div>
                    )}
                    {payment?.vendorPayout?.transferId && (
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.transferId")}
                        </span>
                        <span className="detail-value detail-value--mono">
                          {payment.vendorPayout.transferId}
                        </span>
                      </div>
                    )}
                    {payment.maintenanceRequestUid && hasServiceRequests && (
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.serviceRequest")}
                        </span>
                        <span className="detail-value">
                          <Link
                            href={`/service_requests/${cuid}/${payment.maintenanceRequestUid}`}
                            className="detail-link"
                          >
                            {t("detail.viewServiceRequest")}
                          </Link>
                        </span>
                      </div>
                    )}
                    {canPayVendor && (
                      <div className="detail-row" style={{ marginTop: "1rem" }}>
                        <Button
                          label={t("detail.payVendor")}
                          className="btn btn-primary"
                          onClick={handleOpenPayVendor}
                          icon={
                            <Icon
                              name={
                                isPayVendorLocked
                                  ? "bx-lock-alt"
                                  : "bx-transfer"
                              }
                            />
                          }
                          iconPosition={isPayVendorLocked ? "right" : "left"}
                          disabled={isMutating}
                        />
                      </div>
                    )}
                  </div>
                </PanelContent>
              </Panel>
            ) : (
              /* Status History — shown for non-maintenance payments */
              timelineItems.length > 1 && (
                <Panel variant="alt-2">
                  <PanelHeader header={{ title: "Status History" }} />
                  <PanelContent>
                    <Timeline
                      items={timelineItems}
                      ariaLabel="Payment status history"
                    />
                  </PanelContent>
                </Panel>
              )
            )}
            {/* Property Info */}
            <Panel variant="alt-2">
              <PanelHeader header={{ title: t("detail.property") }} />
              <PanelContent>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-label">Address</span>
                    <span className="detail-value">
                      {payment.leaseInfo?.address || payment.property.address}
                      {payment.leaseInfo?.unitNumber &&
                        `, Unit ${payment.leaseInfo.unitNumber}`}
                    </span>
                  </div>
                  {payment.leaseInfo?.propertyType && (
                    <div className="detail-row">
                      <span className="detail-label">Type</span>
                      <span className="detail-value text-capitalize">
                        {payment.leaseInfo.propertyType}
                      </span>
                    </div>
                  )}
                  {((payment.leaseInfo?.bedrooms ?? 0) > 0 ||
                    (payment.leaseInfo?.bathrooms ?? 0) > 0) && (
                    <div className="detail-row">
                      <span className="detail-label">Layout</span>
                      <span className="detail-value">
                        {[
                          (payment.leaseInfo?.bedrooms ?? 0) > 0 &&
                            `${payment.leaseInfo?.bedrooms} bed`,
                          (payment.leaseInfo?.bathrooms ?? 0) > 0 &&
                            `${payment.leaseInfo?.bathrooms} bath`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  )}
                  {payment.leaseInfo?.propertyStatus && (
                    <div className="detail-row">
                      <span className="detail-label">Status</span>
                      <span className="detail-value text-capitalize">
                        {payment.leaseInfo.propertyStatus}
                      </span>
                    </div>
                  )}
                  {payment.leaseInfo?.propertyManager && (
                    <>
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.manager")}
                        </span>
                        <span className="detail-value">
                          {payment.leaseInfo.propertyManager.fullName}
                        </span>
                      </div>
                      {payment.leaseInfo.propertyManager.email && (
                        <div className="detail-row">
                          <span className="detail-label">
                            {t("detail.managerEmail")}
                          </span>
                          <span className="detail-value">
                            {payment.leaseInfo.propertyManager.email}
                          </span>
                        </div>
                      )}
                      {payment.leaseInfo.propertyManager.phoneNumber && (
                        <div className="detail-row">
                          <span className="detail-label">
                            {t("detail.managerContact")}
                          </span>
                          <span className="detail-value">
                            {payment.leaseInfo.propertyManager.phoneNumber}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>

        {/* Vendor Payout — only for maintenance payments */}
        {payment.vendorPayout && (
          <div className="flex-row">
            <PanelsWrapper>
              {/* Tenant Info */}
              <Panel variant="alt-2">
                <PanelHeader header={{ title: t("table.tenant") }} />
                <PanelContent>
                  <div className="table-user-info">
                    <div className="table-user-avatar">
                      {payment.tenant.avatar ? (
                        <Image
                          src={payment.tenant.avatar}
                          alt={payment.tenant.fullName}
                          width={40}
                          height={40}
                        />
                      ) : (
                        <div className="avatar-placeholder">
                          {payment.tenant.fullName
                            .split(" ")
                            .map((n: string) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </div>
                      )}
                    </div>
                    <div className="table-user-details">
                      <div className="table-user-name">
                        {payment.tenant.fullName}
                      </div>
                      <div className="table-user-email">
                        {payment.tenant.email}
                      </div>
                    </div>
                  </div>
                  <div className="detail-grid detail-grid--bordered">
                    {payment.tenant.phoneNumber && (
                      <div className="detail-row">
                        <span className="detail-label">Contact</span>
                        <span className="detail-value">
                          {payment.tenant.phoneNumber}
                        </span>
                      </div>
                    )}
                    {payment.leaseInfo?.leaseNumber && (
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("create.lease")}
                        </span>
                        <span className="detail-value">
                          {payment.leaseInfo.leaseNumber}
                        </span>
                      </div>
                    )}
                    {payment.leaseInfo?.startDate &&
                      payment.leaseInfo?.endDate && (
                        <div className="detail-row">
                          <span className="detail-label">
                            {t("detail.leasePeriod")}
                          </span>
                          <span className="detail-value">
                            {formatDate(payment.leaseInfo.startDate, {
                              displayFormat: "shortMonth",
                            })}{" "}
                            -{" "}
                            {formatDate(payment.leaseInfo.endDate, {
                              displayFormat: "shortMonth",
                            })}
                          </span>
                        </div>
                      )}
                    {payment.leaseInfo?.status && (
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("detail.leaseStatus")}
                        </span>
                        <span className="detail-value text-capitalize">
                          {payment.leaseInfo.status}
                        </span>
                      </div>
                    )}
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}

        <SRPayVendorModal
          isOpen={showPayVendorModal}
          amountInCents={payment?.vendorPayout?.invoiceAmount}
          currency={payment?.vendorPayout?.invoiceCurrency || payment?.currency}
          vendorName={payment?.vendorPayout?.vendorName}
          isLoading={isPayingVendor}
          onClose={() => setShowPayVendorModal(false)}
          onConfirm={handlePayVendor}
        />

        {/* Notes */}
        {payment.notes && payment.notes.length > 0 && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: "Notes" }} />
                <PanelContent>
                  <div className="notes-list">
                    {payment.notes.map((noteItem, index) => (
                      <div key={index} className="note-item">
                        <div className="note-header">
                          <span className="note-author">{noteItem.author}</span>
                          <span className="note-date">
                            {formatDate(noteItem.createdAt, {
                              displayFormat: "shortMonth",
                            })}
                          </span>
                        </div>
                        <p className="note-text">{noteItem.note}</p>
                      </div>
                    ))}
                  </div>
                </PanelContent>
              </Panel>
            </PanelsWrapper>
          </div>
        )}
      </div>
    </div>
  );
}
