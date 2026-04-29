import { Icon } from "@components/Icon";
import { Tooltip } from "antd";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { PageHeader } from "@components/PageElements/Header";
import { PaymentRecord, PaymentRecordStatus } from "@interfaces/payment.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { PayConfirmModal } from "../../components/PayConfirmModal";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const STATUS_BADGE_MAP: Record<
  string,
  { status: "active" | "inactive" | "warning" | "completed" | "error"; label: string }
> = {
  pending:   { status: "warning",   label: "Pending" },
  paid:      { status: "completed", label: "Paid" },
  overdue:   { status: "error",     label: "Overdue" },
  failed:    { status: "error",     label: "Failed" },
  cancelled: { status: "inactive",  label: "Cancelled" },
  refunded:  { status: "active",    label: "Refunded" },
};

interface PaymentMethodData {
  hasPaymentMethod: boolean;
  bankName?: string;
  last4?: string;
  accountType?: string;
  type?: string;
}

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
  canDownloadReceipt: boolean;
  handleBack: () => void;
  handleDownloadReceipt: () => void;
  handlePay: () => void;
  handleConfirmPay: () => void;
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
  isMaxedOut,
  showConfirm,
  setShowConfirm,
  handleBack,
  handleDownloadReceipt,
  handlePay,
  handleConfirmPay,
}: TenantPaymentDetailViewProps) {
  if (isLoading) {
    return <Loading size="regular" description="Loading payment details..." />;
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
              : null,
          ]
            .filter(Boolean)
            .join(" · ") || undefined
        }
        withBreadcrumb={false}
        headerBtn={
          <div className="header-actions">
            {isMaxedOut ? (
              <Tooltip title="Maximum retry attempts reached — please contact your property manager">
                <span>
                  <Button
                    label="Max retries reached"
                    className="btn btn-sm btn-danger"
                    type="button"
                    disabled
                  />
                </span>
              </Tooltip>
            ) : (canPay || canRetry) ? (
              <Tooltip
                title={
                  !onlinePaymentsEnabled
                    ? "Online payments have been disabled by your property manager"
                    : ""
                }
              >
                <span>
                  <Button
                    label={isPaying ? "Processing..." : isRetry ? "Retry Payment" : "Pay Now"}
                    className={`btn ${isRetry ? "btn-warning" : "btn-primary"}`}
                    type="button"
                    onClick={handlePay}
                    disabled={!onlinePaymentsEnabled || isPaying}
                    loading={isPaying}
                    icon={<i className="bx bx-credit-card" />}
                  />
                </span>
              </Tooltip>
            ) : null}
            <Button
              label="Download Receipt"
              className="btn btn-outline"
              onClick={handleDownloadReceipt}
              icon={<Icon name="bx-download" />}
              disabled={!canDownloadReceipt}
            />
            <Button
              label="Back"
              className="btn btn-default"
              onClick={handleBack}
              icon={<Icon name="bx-arrow-back" />}
            />
          </div>
        }
      />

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
                      <span className="detail-label">Receipt</span>
                      <span className="detail-value">
                        <a
                          href={payment.receipt.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="detail-link"
                        >
                          {payment.receipt.filename || "View Receipt"}
                        </a>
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
                  {payment.processingFee > 0 && (
                    <div className="detail-row">
                      <span className="detail-label">Processing Fee</span>
                      <span className="detail-value">
                        {formatCurrency(
                          payment.processingFee,
                          payment.currency
                        )}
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

                {payment.refundedAt && (
                  <div className="refund-section">
                    <div className="refund-header">
                      <Icon name="bx-revision" />
                      <span>Refund Processed</span>
                    </div>
                    <div className="detail-grid">
                      <div className="detail-row">
                        <span className="detail-label">Refund Amount</span>
                        <span className="detail-value">
                          {payment.refundAmount
                            ? formatCurrency(
                                payment.refundAmount,
                                payment.currency
                              )
                            : "—"}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-label">Refund Date</span>
                        <span className="detail-value">
                          {formatDate(payment.refundedAt, {
                            displayFormat: "shortMonth",
                          })}
                        </span>
                      </div>
                      {payment.refundReason && (
                        <div className="detail-row">
                          <span className="detail-label">Reason</span>
                          <span className="detail-value">
                            {payment.refundReason}
                          </span>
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
                    {payment.leaseInfo.startDate &&
                      payment.leaseInfo.endDate && (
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

      <PayConfirmModal
        payment={payment as any}
        paymentMethod={paymentMethod}
        currency={payment.currency ?? "USD"}
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmPay}
        isProcessing={isPaying}
        pmName={pmName}
      />
    </div>
  );
}
