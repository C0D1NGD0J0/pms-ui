import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { Timeline } from "@components/Timeline";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { Tooltip } from "@components/FormElements";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import { getRefundDetails } from "@utils/paymentHelpers";
import { buildPaymentTimeline } from "@utils/timelineBuilders";
import type { PaymentMethodData } from "@interfaces/payment.interface";
import type { PaymentProofFormValues } from "@validations/payment.validations";
import { PAYMENT_STATUS_BADGE_MAP as STATUS_BADGE_MAP } from "@utils/statusMaps";
import {
  PaymentRecordStatus,
  PaymentRecord,
} from "@interfaces/payment.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { PayConfirmModal } from "../../components/PayConfirmModal";
import { SendPaymentProofModal } from "../../components/SendPaymentProofModal";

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

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface TenantPaymentDetailViewProps {
  payment: PaymentRecord | null | undefined;
  isLoading: boolean;
  isPaying: boolean;
  paymentMethod: PaymentMethodData | null;
  onlinePaymentsEnabled: boolean;
  pmName?: string;
  totalAmount: number;
  canPay: boolean;
  canRetry: boolean;
  isMaxedOut: boolean;
  showConfirm: boolean;
  setShowConfirm: (v: boolean) => void;
  isRedirecting: boolean;
  canDownloadReceipt: boolean;
  isDownloadingReceipt: boolean;
  handleBack: () => void;
  handleDownloadReceipt: () => void;
  handlePay: () => void;
  handleConfirmPay: () => void;
  handlePayWithCard: () => void;
  canSendProof: boolean;
  isAwaitingConfirmation: boolean;
  proofRejectionReason?: string;
  paymentInstructions?: string;
  showProofForm: boolean;
  setShowProofForm: (v: boolean) => void;
  isSubmittingProof: boolean;
  handleSubmitProof: (values: PaymentProofFormValues, receipt: File) => void;
  handleProofFileError: (message: string) => void;
  currencySymbol: string;
}

export function TenantPaymentDetailView({
  payment,
  isLoading,
  isPaying,
  paymentMethod,
  onlinePaymentsEnabled,
  pmName,
  totalAmount,
  canPay,
  canRetry,
  canDownloadReceipt,
  isDownloadingReceipt,
  isMaxedOut,
  showConfirm,
  setShowConfirm,
  isRedirecting,
  handleBack,
  handleDownloadReceipt,
  handlePay,
  handleConfirmPay,
  handlePayWithCard,
  canSendProof,
  isAwaitingConfirmation,
  proofRejectionReason,
  paymentInstructions,
  showProofForm,
  setShowProofForm,
  isSubmittingProof,
  handleSubmitProof,
  handleProofFileError,
  currencySymbol,
}: TenantPaymentDetailViewProps) {
  const t = useTranslations("tenantPortal.payments");
  const tProof = useTranslations("tenantPortal.payments.proof");
  const timelineItems = payment ? buildPaymentTimeline(payment) : [];
  const isPaymentInFlight = isPaying || isRedirecting;
  const isMutating = isPaymentInFlight || isDownloadingReceipt;

  if (isLoading) {
    return <Loading size="regular" description={t("processing")} />;
  }

  if (!payment) {
    return (
      <div className="page tenant-portal-payment-detail">
        <PageHeader
          title="Payment Not Found"
          withBreadcrumb={false}
          headerBtn={
            <Button
              label="Back to Payments"
              className="btn btn-default"
              onClick={handleBack}
              icon={<Icon name="bx-arrow-back" />}
            />
          }
        />
      </div>
    );
  }

  const badge = STATUS_BADGE_MAP[payment.status] ?? {
    status: "inactive" as const,
    label: payment.status,
  };

  const isRetry = payment.status === PaymentRecordStatus.FAILED;
  const refund = getRefundDetails(payment);

  return (
    <div className="page payment-detail-page tenant-portal-payment-detail">
      <PageHeader
        title={`Invoice ${payment.invoiceNumber}`}
        subtitle={
          [
            payment.period
              ? `${MONTH_NAMES[payment.period.month - 1]} ${payment.period.year}`
              : null,
            payment.leaseInfo?.unitNumber
              ? `Unit ${payment.leaseInfo.unitNumber}`
              : payment.ownerUnitInfo
                ? [
                    payment.ownerUnitInfo.propertyName,
                    `Unit ${payment.ownerUnitInfo.unitNumber}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : null,
          ]
            .filter(Boolean)
            .join(" · ") || undefined
        }
        withBreadcrumb={false}
        headerBtn={
          <div className="header-actions">
            {isMaxedOut ? (
              <Tooltip content={t("maxRetries")}>
                <span>
                  <Button
                    label="Max retries reached"
                    className="btn btn-sm btn-danger"
                    type="button"
                    disabled
                  />
                </span>
              </Tooltip>
            ) : canPay || canRetry ? (
              <Tooltip
                content={!onlinePaymentsEnabled ? t("paymentsDisabled") : ""}
              >
                <span>
                  <Button
                    label={
                      isPaying
                        ? t("processing")
                        : isRetry
                          ? t("retryPayment")
                          : t("payNow")
                    }
                    className={`btn ${isRetry ? "btn-warning" : "btn-primary"}`}
                    type="button"
                    onClick={handlePay}
                    disabled={!onlinePaymentsEnabled || isMutating}
                    loading={isPaying}
                    icon={<Icon name="bx-credit-card" />}
                  />
                </span>
              </Tooltip>
            ) : null}
            {canSendProof && (
              <Button
                label={tProof("sendProof")}
                className="btn btn-primary"
                type="button"
                onClick={() => setShowProofForm(true)}
                disabled={isMutating || isSubmittingProof}
                icon={<Icon name="bx-upload" />}
              />
            )}
            <Button
              label="Download Receipt"
              className="btn btn-outline"
              onClick={handleDownloadReceipt}
              icon={<Icon name="bx-download" />}
              disabled={!canDownloadReceipt || isPaymentInFlight}
              loading={isDownloadingReceipt}
            />
            <Button
              label="Back"
              className="btn btn-default"
              onClick={handleBack}
              icon={<Icon name="bx-arrow-back" />}
              disabled={isMutating}
            />
          </div>
        }
      />

      {/* Paid outside the app: how to pay, and where the tenant's proof stands */}
      {paymentInstructions && !isAwaitingConfirmation && (
        <Banner
          type="info"
          icon="bx-info-circle"
          title={tProof("howToPay")}
          description={paymentInstructions}
        />
      )}
      {isAwaitingConfirmation && (
        <Banner
          type="info"
          icon="bx-time-five"
          title={tProof("awaitingTitle")}
          description={tProof("awaitingMessage")}
        />
      )}
      {proofRejectionReason && (
        <Banner
          type="warning"
          icon="bx-error-circle"
          title={tProof("rejectedTitle")}
          description={tProof("rejectedMessage", {
            reason: proofRejectionReason,
          })}
        />
      )}

      <div className="flex-row">
        <PanelsWrapper>
          {/* Payment Summary */}
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Payment Summary" }} />
            <PanelContent>
              <div className="detail-grid">
                <div className="detail-row">
                  <span className="detail-label">Status</span>
                  <span className="detail-value">
                    <StatusBadge status={badge.status}>
                      {badge.label}
                    </StatusBadge>
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Invoice</span>
                  <span className="detail-value">{payment.invoiceNumber}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Type</span>
                  <span className="detail-value">
                    {payment.paymentType
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (c) => c.toUpperCase())}
                  </span>
                </div>
                {(payment.stripePaymentMethodType || payment.paymentMethod) && (
                  <div className="detail-row">
                    <span className="detail-label">Payment Method</span>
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
                    <span className="detail-label">Period</span>
                    <span className="detail-value">
                      {MONTH_NAMES[payment.period.month - 1]}{" "}
                      {payment.period.year}
                    </span>
                  </div>
                )}
                <div className="detail-row">
                  <span className="detail-label">Due Date</span>
                  <span className="detail-value">
                    {payment.dueDate
                      ? formatDate(payment.dueDate, {
                          displayFormat: "shortMonth",
                        })
                      : "—"}
                  </span>
                </div>
                {payment.chargedAt && (
                  <div className="detail-row">
                    <span className="detail-label">Charged On</span>
                    <span className="detail-value">
                      {formatDate(payment.chargedAt, {
                        displayFormat: "shortMonth",
                      })}
                    </span>
                  </div>
                )}
                {payment.paidAt && (
                  <div className="detail-row">
                    <span className="detail-label">Paid On</span>
                    <span className="detail-value">
                      {formatDate(payment.paidAt, {
                        displayFormat: "shortMonth",
                      })}
                    </span>
                  </div>
                )}
                {payment.receipt?.url && (
                  <div className="detail-row">
                    <span className="detail-label">
                      {payment.isManualEntry ? "Receipt" : t("cardReceipt")}
                    </span>
                    <span className="detail-value">
                      <Link
                        href={payment.receipt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="detail-link"
                      >
                        {payment.receipt.filename || "View Receipt"}
                      </Link>
                    </span>
                  </div>
                )}
                {payment.status === PaymentRecordStatus.FAILED &&
                  payment.failure?.reason && (
                    <div className="detail-row">
                      <span className="detail-label">Failure Reason</span>
                      <span className="detail-value detail-value--danger">
                        {payment.failure.reason}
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
                          style={{ marginLeft: "8px", display: "inline-block" }}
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
            <PanelHeader header={{ title: "Amount" }} />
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
                    <span className="detail-label">Base Amount</span>
                    <span className="detail-value">
                      {formatCurrency(payment.baseAmount, payment.currency)}
                    </span>
                  </div>
                )}
                <div className="detail-row detail-row--total">
                  <span className="detail-label">Total</span>
                  <span className="detail-value detail-value--total">
                    {formatCurrency(totalAmount, payment.currency)}
                  </span>
                </div>
              </div>

              {refund.refundedAt && (
                <div className="refund-section">
                  <div className="refund-header">
                    <Icon name="bx-revision" />
                    <span>Refund Processed</span>
                  </div>
                  <div className="detail-grid">
                    <div className="detail-row">
                      <span className="detail-label">Refund Amount</span>
                      <span className="detail-value">
                        {refund.amount
                          ? formatCurrency(refund.amount, payment.currency)
                          : "—"}
                      </span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">Refund Date</span>
                      <span className="detail-value">
                        {formatDate(refund.refundedAt, {
                          displayFormat: "shortMonth",
                        })}
                      </span>
                    </div>
                    {refund.reason && (
                      <div className="detail-row">
                        <span className="detail-label">Reason</span>
                        <span className="detail-value">{refund.reason}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      {/* Lease & Property */}
      {payment.leaseInfo && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Property & Lease" }} />
              <PanelContent>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-label">Address</span>
                    <span className="detail-value">
                      {payment.leaseInfo.address || payment.property?.address}
                      {payment.leaseInfo.unitNumber &&
                        `, Unit ${payment.leaseInfo.unitNumber}`}
                    </span>
                  </div>
                  {payment.leaseInfo.leaseNumber && (
                    <div className="detail-row">
                      <span className="detail-label">Lease</span>
                      <span className="detail-value">
                        {payment.leaseInfo.leaseNumber}
                      </span>
                    </div>
                  )}
                  {payment.leaseInfo.startDate && payment.leaseInfo.endDate && (
                    <div className="detail-row">
                      <span className="detail-label">Lease Period</span>
                      <span className="detail-value">
                        {formatDate(payment.leaseInfo.startDate, {
                          displayFormat: "shortMonth",
                        })}{" "}
                        —{" "}
                        {formatDate(payment.leaseInfo.endDate, {
                          displayFormat: "shortMonth",
                        })}
                      </span>
                    </div>
                  )}
                  {payment.leaseInfo.status && (
                    <div className="detail-row">
                      <span className="detail-label">Lease Status</span>
                      <span className="detail-value text-capitalize">
                        {payment.leaseInfo.status}
                      </span>
                    </div>
                  )}
                  {((payment.leaseInfo.bedrooms ?? 0) > 0 ||
                    (payment.leaseInfo.bathrooms ?? 0) > 0) && (
                    <div className="detail-row">
                      <span className="detail-label">Layout</span>
                      <span className="detail-value">
                        {[
                          (payment.leaseInfo.bedrooms ?? 0) > 0 &&
                            `${payment.leaseInfo.bedrooms} bed`,
                          (payment.leaseInfo.bathrooms ?? 0) > 0 &&
                            `${payment.leaseInfo.bathrooms} bath`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  )}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}

      {/* Status Timeline */}
      {timelineItems.length > 1 && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Status History" }} />
              <PanelContent>
                <Timeline
                  items={timelineItems}
                  ariaLabel="Payment status history"
                />
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}

      <PayConfirmModal
        payment={payment}
        paymentMethod={paymentMethod}
        currency={payment.currency ?? "USD"}
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmPay}
        onPayWithCard={handlePayWithCard}
        isProcessing={isPaying}
        isRedirecting={isRedirecting}
        pmName={pmName}
      />

      <SendPaymentProofModal
        isOpen={showProofForm}
        amountInCents={payment.baseAmount}
        currencySymbol={currencySymbol}
        isSubmitting={isSubmittingProof}
        onClose={() => setShowProofForm(false)}
        onSubmit={handleSubmitProof}
        onError={handleProofFileError}
      />
    </div>
  );
}
