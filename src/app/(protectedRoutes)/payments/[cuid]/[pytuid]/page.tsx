"use client";

import Image from "next/image";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import { useNotification } from "@hooks/useNotification";
import { withClientAccess } from "@hooks/permissionHOCs";
import { formatCurrency, formatDate } from "@utils/index";
import { PageHeader } from "@components/PageElements/Header";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { usePayment } from "../hooks";

interface PaymentDetailPageProps {
  params: Promise<{ cuid: string; pytuid: string }>;
}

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

const getStatusVariant = (status: PaymentRecordStatus): string => {
  switch (status) {
    case PaymentRecordStatus.PAID:
      return "success";
    case PaymentRecordStatus.PENDING:
      return "warning";
    case PaymentRecordStatus.OVERDUE:
      return "danger";
    case PaymentRecordStatus.FAILED:
      return "danger";
    case PaymentRecordStatus.CANCELLED:
      return "muted";
    case PaymentRecordStatus.REFUNDED:
      return "info";
    default:
      return "muted";
  }
};

const formatPaymentType = (type: PaymentRecordType): string => {
  switch (type) {
    case PaymentRecordType.RENT:
      return "Rent";
    case PaymentRecordType.MAINTENANCE:
      return "Maintenance";
    case PaymentRecordType.LATE_FEE:
      return "Late Fee";
    default:
      return type;
  }
};

function PaymentDetailPage({ params }: PaymentDetailPageProps) {
  const { cuid, pytuid } = React.use(params);
  const router = useRouter();
  const permission = useUnifiedPermissions();
  const { openNotification } = useNotification();
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const {
    payment,
    isLoading,
    cancelPayment,
    isCancelling,
    refundPayment,
    isRefunding,
  } = usePayment(cuid, pytuid);

  if (!permission.canViewPayments()) {
    return (
      <div className="page-container">
        <div className="access-denied">
          <i className="bx bx-lock-alt"></i>
          <h3>Access Restricted</h3>
          <p>You don&apos;t have permission to view payment details.</p>
        </div>
      </div>
    );
  }

  const handleBack = () => {
    router.push(`/payments/${cuid}`);
  };

  const handleCancelPayment = async () => {
    try {
      await cancelPayment();
      setShowCancelConfirm(false);
    } catch {
      // error handled by mutation
    }
  };

  const handleRefundPayment = async () => {
    try {
      const data: { amount?: number; reason?: string } = {};

      if (refundAmount) {
        const amountNumber = parseFloat(refundAmount);
        const isValidNumber = Number.isFinite(amountNumber) && amountNumber > 0;

        let exceedsPayment = false;
        if (payment && typeof payment.baseAmount === "number") {
          // payment.baseAmount is assumed to be in cents, refundAmount is in main currency units
          exceedsPayment = amountNumber * 100 > payment.baseAmount;
        }

        if (!isValidNumber || exceedsPayment) {
          openNotification(
            "error",
            "Invalid refund amount",
            "Please enter a valid refund amount greater than 0 that does not exceed the original payment amount."
          );
          return;
        }

        data.amount = Math.round(amountNumber * 100);
      }
      if (refundReason.trim()) data.reason = refundReason.trim();
      await refundPayment(data);
      setShowRefundForm(false);
      setRefundAmount("");
      setRefundReason("");
    } catch {
      // error handled by mutation
    }
  };

  const handleDownloadReceipt = () => {
    if (payment?.receipt?.url) {
      window.open(payment.receipt.url, "_blank");
    }
  };

  const breadcrumbItems = [
    { title: "Dashboard", href: "/dashboard" },
    { title: "Payments", href: `/payments/${cuid}` },
    { title: payment?.invoiceNumber || "Payment Detail" },
  ];

  const canCancel =
    payment &&
    permission.canUpdatePayment() &&
    (payment.status === PaymentRecordStatus.PENDING ||
      payment.status === PaymentRecordStatus.OVERDUE);

  const canRefund =
    payment &&
    permission.canUpdatePayment() &&
    payment.status === PaymentRecordStatus.PAID &&
    !!payment.gatewayChargeId;

  if (isLoading) {
    return (
      <div className="page-container">
        <Loading size="regular" description="Loading payment details..." />
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="page-container">
        <PageHeader
          title="Payment Not Found"
          withBreadcrumb={true}
          breadcrumbItems={[
            { title: "Dashboard", href: "/dashboard" },
            { title: "Payments", href: `/payments/${cuid}` },
            { title: "Not Found" },
          ]}
          headerBtn={
            <Button
              label="Back to Payments"
              className="btn btn-default"
              onClick={handleBack}
              icon={<i className="bx bx-arrow-back"></i>}
            />
          }
        />
      </div>
    );
  }

  const totalAmount = payment.baseAmount + payment.processingFee;

  return (
    <div className="page-container">
      <div className="page payment-detail-page">
        <PageHeader
          title={`Invoice ${payment.invoiceNumber}`}
          subtitle={
            payment.period
              ? `${MONTH_NAMES[payment.period.month - 1]} ${payment.period.year}`
              : undefined
          }
          withBreadcrumb={true}
          breadcrumbItems={breadcrumbItems}
          headerBtn={
            <div className="flex-row gap-sm">
              {canRefund && !showRefundForm && !showCancelConfirm && (
                <Button
                  label="Refund Payment"
                  className="btn btn-warning"
                  onClick={() => setShowRefundForm(true)}
                  icon={<i className="bx bx-revision"></i>}
                  disabled={isRefunding}
                />
              )}
              {canCancel && !showCancelConfirm && !showRefundForm && (
                <Button
                  label="Cancel Payment"
                  className="btn btn-danger"
                  onClick={() => setShowCancelConfirm(true)}
                  icon={<i className="bx bx-x-circle"></i>}
                  disabled={isCancelling}
                />
              )}
              {showCancelConfirm && (
                <>
                  <Button
                    label="Confirm Cancel"
                    className="btn btn-danger"
                    onClick={handleCancelPayment}
                    disabled={isCancelling}
                    icon={
                      <i
                        className={
                          isCancelling
                            ? "bx bx-loader-alt bx-spin"
                            : "bx bx-check"
                        }
                      ></i>
                    }
                  />
                  <Button
                    label="Keep"
                    className="btn btn-default"
                    onClick={() => setShowCancelConfirm(false)}
                    disabled={isCancelling}
                    icon={<i className="bx bx-x"></i>}
                  />
                </>
              )}
              <Button
                label="Download Receipt"
                className="btn btn-primary"
                onClick={handleDownloadReceipt}
                icon={<i className="bx bx-download"></i>}
                disabled={!payment.receipt?.url}
              />
              <Button
                label="Back to Payments"
                className="btn btn-default"
                onClick={handleBack}
                icon={<i className="bx bx-arrow-back"></i>}
              />
            </div>
          }
        />

        {showRefundForm && payment && (
          <div className="flex-row">
            <PanelsWrapper>
              <Panel variant="alt-2">
                <PanelHeader header={{ title: "Process Refund" }} />
                <PanelContent>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "1rem",
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">
                        Refund Amount (optional)
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder={`Leave blank for full refund (${formatCurrency(payment.baseAmount / 100, payment.currency)})`}
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        min="0.01"
                        max={payment.baseAmount / 100}
                        step="0.01"
                        disabled={isRefunding}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Reason (optional)</label>
                      <textarea
                        className="form-control"
                        placeholder="Enter reason for refund..."
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        rows={3}
                        maxLength={500}
                        disabled={isRefunding}
                      />
                    </div>
                    <div className="flex-row gap-sm">
                      <Button
                        label={isRefunding ? "Processing..." : "Confirm Refund"}
                        className="btn btn-danger"
                        onClick={handleRefundPayment}
                        disabled={isRefunding}
                        icon={
                          <i
                            className={
                              isRefunding
                                ? "bx bx-loader-alt bx-spin"
                                : "bx bx-check"
                            }
                          ></i>
                        }
                      />
                      <Button
                        label="Cancel"
                        className="btn btn-default"
                        onClick={() => {
                          setShowRefundForm(false);
                          setRefundAmount("");
                          setRefundReason("");
                        }}
                        disabled={isRefunding}
                        icon={<i className="bx bx-x"></i>}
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
              <PanelHeader header={{ title: "Payment Summary" }} />
              <PanelContent>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-label">Status</span>
                    <span
                      className={`status ${getStatusVariant(payment.status)}`}
                    >
                      {payment.status}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Invoice Number</span>
                    <span className="detail-value">
                      {payment.invoiceNumber}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Payment Type</span>
                    <span className="detail-value">
                      {formatPaymentType(payment.paymentType)}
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
                        : "-"}
                    </span>
                  </div>
                  {payment.paidAt && (
                    <div className="detail-row">
                      <span className="detail-label">Paid Date</span>
                      <span className="detail-value">
                        {formatDate(payment.paidAt, {
                          displayFormat: "shortMonth",
                        })}
                      </span>
                    </div>
                  )}
                  {payment.gatewayPaymentId && (
                    <div className="detail-row">
                      <span className="detail-label">Transaction ID</span>
                      <span className="detail-value detail-value--mono">
                        {payment.gatewayPaymentId}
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
                          style={{
                            color: "var(--primary-color)",
                            textDecoration: "underline",
                          }}
                        >
                          {payment.receipt.filename || "Download Receipt"}
                        </a>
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
                  <div className="detail-row">
                    <span className="detail-label">Base Amount</span>
                    <span className="detail-value">
                      {formatCurrency(
                        payment.baseAmount / 100,
                        payment.currency
                      )}
                    </span>
                  </div>
                  {payment.processingFee > 0 && (
                    <div className="detail-row">
                      <span className="detail-label">Processing Fee</span>
                      <span className="detail-value">
                        {formatCurrency(
                          payment.processingFee / 100,
                          payment.currency
                        )}
                      </span>
                    </div>
                  )}
                  <div className="detail-row detail-row--total">
                    <span className="detail-label">Total</span>
                    <span className="detail-value detail-value--total">
                      {formatCurrency(totalAmount / 100, payment.currency)}
                    </span>
                  </div>
                </div>

                {/* Refund section */}
                {payment.refundedAt && (
                  <div className="refund-section">
                    <div className="refund-header">
                      <i className="bx bx-revision"></i>
                      <span>Refund Processed</span>
                    </div>
                    <div className="detail-grid">
                      <div className="detail-row">
                        <span className="detail-label">Refund Amount</span>
                        <span className="detail-value">
                          {payment.refundAmount
                            ? formatCurrency(
                                payment.refundAmount / 100,
                                payment.currency
                              )
                            : "-"}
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
                          <span className="detail-label">Refund Reason</span>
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

        <div className="flex-row">
          <PanelsWrapper>
            {/* Tenant Info */}
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Tenant" }} />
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
                <div
                  className="detail-grid"
                  style={{
                    marginTop: "1.5rem",
                    paddingTop: "1.5rem",
                    borderTop: "1px solid rgba(0,0,0,0.1)",
                  }}
                >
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
                      <span className="detail-label">Lease</span>
                      <span className="detail-value">
                        {payment.leaseInfo.leaseNumber}
                      </span>
                    </div>
                  )}
                  {payment.leaseInfo?.startDate &&
                    payment.leaseInfo?.endDate && (
                      <div className="detail-row">
                        <span className="detail-label">Lease Period</span>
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
                      <span className="detail-label">Lease Status</span>
                      <span
                        className="detail-value"
                        style={{ textTransform: "capitalize" }}
                      >
                        {payment.leaseInfo.status}
                      </span>
                    </div>
                  )}
                </div>
              </PanelContent>
            </Panel>

            {/* Property Info */}
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Property" }} />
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
                      <span
                        className="detail-value"
                        style={{ textTransform: "capitalize" }}
                      >
                        {payment.leaseInfo.propertyType}
                      </span>
                    </div>
                  )}
                  {(payment.leaseInfo?.bedrooms !== undefined ||
                    payment.leaseInfo?.bathrooms !== undefined) && (
                    <div className="detail-row">
                      <span className="detail-label">Layout</span>
                      <span className="detail-value">
                        {[
                          payment.leaseInfo?.bedrooms !== undefined &&
                            `${payment.leaseInfo.bedrooms} bed`,
                          payment.leaseInfo?.bathrooms !== undefined &&
                            `${payment.leaseInfo.bathrooms} bath`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  )}
                  {payment.leaseInfo?.propertyStatus && (
                    <div className="detail-row">
                      <span className="detail-label">Status</span>
                      <span
                        className="detail-value"
                        style={{ textTransform: "capitalize" }}
                      >
                        {payment.leaseInfo.propertyStatus}
                      </span>
                    </div>
                  )}
                  {payment.leaseInfo?.propertyManager && (
                    <>
                      <div className="detail-row">
                        <span className="detail-label">Manager</span>
                        <span className="detail-value">
                          {payment.leaseInfo.propertyManager.fullName}
                        </span>
                      </div>
                      {payment.leaseInfo.propertyManager.email && (
                        <div className="detail-row">
                          <span className="detail-label">Manager Email</span>
                          <span className="detail-value">
                            {payment.leaseInfo.propertyManager.email}
                          </span>
                        </div>
                      )}
                      {payment.leaseInfo.propertyManager.phoneNumber && (
                        <div className="detail-row">
                          <span className="detail-label">Manager Contact</span>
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

export default withClientAccess(PaymentDetailPage);
