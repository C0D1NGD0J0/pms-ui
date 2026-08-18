import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency } from "@utils/currencyMapper";
import { PanelsWrapper, Panel } from "@components/Panel";
import { PAYMENT_STATUS_OPTIONS } from "@utils/constants";
import { Tooltip, Button, Select } from "@components/FormElements";
import { PAYMENT_STATUS_BADGE_MAP as STATUS_BADGE_MAP } from "@utils/statusMaps";
import {
  PaymentRecordStatus,
  PaymentRecordType,
} from "@interfaces/payment.interface";
import type {
  PaymentMethodData,
  PaymentListItem,
  PaymentStats,
} from "@interfaces/payment.interface";
import {
  isPaymentActionable,
  MAX_PAYMENT_RETRIES,
  isPaymentRetryable,
} from "@utils/paymentWindowUtils";

import { PayConfirmModal } from "../components/PayConfirmModal";
import { PaymentMethodCard } from "../components/PaymentMethodCard";

const formatType = (type: string) =>
  type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

interface TenantPaymentsViewProps {
  cuid: string;
  uid: string;
  isLoading: boolean;
  payments: PaymentListItem[];
  stats: PaymentStats | null;
  statusFilter: string;
  handleStatusFilter: (v: string) => void;
  payingPytuid: string | null;
  handlePay: (pytuid: string) => void;
  isFormerTenant: boolean;
  isPendingDeactivation: boolean;
  hasActiveLease: boolean;
  onlinePaymentsEnabled: boolean;
  // confirm modal
  confirmPayment: PaymentListItem | null;
  setConfirmPayment: (p: PaymentListItem | null) => void;
  handleConfirmPay: () => void;
  handlePayWithCard: () => void;
  isPaying: boolean;
  isRedirecting: boolean;
  // payment method
  paymentMethod: PaymentMethodData | null;
  isLoadingMethod: boolean;
  handleUpdateMethod: () => void;
  handleAddCard: () => void;
  handleRemoveMethod: () => void;
  isUpdatingMethod: boolean;
  pmName?: string;
  gracePeriodDays: number;
}

export function TenantPaymentsView({
  cuid,
  uid,
  isLoading,
  payments,
  stats,
  statusFilter,
  handleStatusFilter,
  payingPytuid,
  handlePay,
  isFormerTenant,
  isPendingDeactivation,
  hasActiveLease,
  onlinePaymentsEnabled,
  confirmPayment,
  setConfirmPayment,
  handleConfirmPay,
  handlePayWithCard,
  isPaying,
  isRedirecting,
  paymentMethod,
  isLoadingMethod,
  handleUpdateMethod,
  handleAddCard,
  handleRemoveMethod,
  isUpdatingMethod,
  pmName,
  gracePeriodDays,
}: TenantPaymentsViewProps) {
  const t = useTranslations("tenantPortal.payments");
  const currency = stats?.currency ?? "USD";

  // First actionable overdue rent payment — drives the pay-now banner
  const firstOverdueRent = useMemo(
    () =>
      payments.find(
        (p) =>
          p.status === PaymentRecordStatus.OVERDUE &&
          p.paymentType === PaymentRecordType.RENT &&
          isPaymentActionable(p, gracePeriodDays)
      ) ?? null,
    [payments, gracePeriodDays]
  );

  const columns: TableColumn<PaymentListItem>[] = useMemo(
    () => [
      {
        title: "Type",
        dataIndex: "paymentType",
        render: (value: string) => formatType(value),
      },
      {
        title: "Amount",
        dataIndex: "baseAmount",
        render: (value: number) => formatCurrency(value, currency),
      },
      {
        title: "Due Date",
        dataIndex: "dueDate",
        render: (value: string) =>
          value ? formatDate(value, { displayFormat: "numeric" }) : "—",
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (value: string, record: PaymentListItem) => {
          const { status, label } = STATUS_BADGE_MAP[value] ?? {
            status: "inactive" as const,
            label: value,
          };
          const badge = <StatusBadge status={status}>{label}</StatusBadge>;
          if (value === PaymentRecordStatus.FAILED && record.failure?.reason) {
            return <Tooltip content={record.failure.reason}>{badge}</Tooltip>;
          }
          return badge;
        },
      },
      {
        title: "Paid",
        dataIndex: "paidAt",
        render: (value: string | undefined) =>
          value ? formatDate(value, { displayFormat: "numeric" }) : "—",
      },
      {
        title: "Period",
        dataIndex: "period",
        render: (value: { month: number; year: number } | undefined) =>
          value ? `${value.month}/${value.year}` : "—",
      },
      {
        title: "",
        dataIndex: "pytuid",
        render: (_: string, record: PaymentListItem) => {
          const isLocked =
            isFormerTenant || isPendingDeactivation || !hasActiveLease;
          const canPay =
            !isLocked &&
            record.paymentType !== PaymentRecordType.LATE_FEE &&
            isPaymentActionable(record, gracePeriodDays);

          const canRetry = !isLocked && isPaymentRetryable(record);

          const isMaxedOut =
            !isLocked &&
            record.status === PaymentRecordStatus.FAILED &&
            (record.failure?.retryCount ?? 0) >= MAX_PAYMENT_RETRIES;

          const detailLink = (
            <Link
              href={`/tenants/${cuid}/${uid}/payments/${record.pytuid}`}
              className="btn btn-sm btn-outline"
            >
              Details
            </Link>
          );

          if (!canPay && !canRetry && !isMaxedOut) {
            if (
              record.receipt?.url &&
              record.status === PaymentRecordStatus.PAID
            ) {
              return (
                <div className="table-actions">
                  <a
                    href={record.receipt.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-outline"
                  >
                    View Invoice
                  </a>
                  {detailLink}
                </div>
              );
            }
            return detailLink;
          }

          if (isMaxedOut) {
            return (
              <div className="table-actions">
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
                {detailLink}
              </div>
            );
          }

          const isRetry = canRetry && !canPay;
          const isProcessing =
            isPaying && confirmPayment?.pytuid === record.pytuid;

          return (
            <div className="table-actions">
              <Tooltip
                content={!onlinePaymentsEnabled ? t("paymentsDisabled") : ""}
              >
                <span>
                  <Button
                    label={
                      isProcessing
                        ? t("processing")
                        : isRetry
                          ? t("retry")
                          : t("pay")
                    }
                    className={`btn btn-sm ${isRetry ? "btn-warning" : "btn-primary"}`}
                    type="button"
                    onClick={() => handlePay(record.pytuid)}
                    disabled={!onlinePaymentsEnabled || isProcessing}
                    loading={isProcessing}
                  />
                </span>
              </Tooltip>
              {detailLink}
            </div>
          );
        },
      },
    ],
    [
      cuid,
      uid,
      isFormerTenant,
      isPendingDeactivation,
      onlinePaymentsEnabled,
      payingPytuid,
      handlePay,
      currency,
      gracePeriodDays,
    ]
  );

  if (isLoading) {
    return <Loading description={t("processing")} size="regular" />;
  }

  const filters = (
    <Select
      id="payment-status-filter"
      name="statusFilter"
      placeholder="All Statuses"
      className="sr-filter-select"
      options={PAYMENT_STATUS_OPTIONS}
      value={statusFilter}
      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
        handleStatusFilter(e.target.value)
      }
    />
  );

  return (
    <div className="page tenant-portal-payments">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        withBreadcrumb={false}
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label={t("totalPaid")}
            value={formatCurrency(stats?.collected ?? 0, currency)}
            color="success"
            icon={<Icon name="bx-dollar-circle" />}
            trend={{ value: t("allTime"), direction: "up" }}
          />
          <Card
            label={t("pending")}
            value={formatCurrency(stats?.pending ?? 0, currency)}
            color="warning"
            icon={<Icon name="bx-time-five" />}
            trend={{ value: t("awaitingPayment"), direction: "neutral" }}
          />
          <Card
            label={t("overdue")}
            value={formatCurrency(stats?.overdue ?? 0, currency)}
            color="danger"
            icon={<Icon name="bx-error-circle" />}
            trend={{ value: t("pastDue"), direction: "neutral" }}
          />
        </CardGrid>

        {firstOverdueRent && !isPendingDeactivation && hasActiveLease && (
          <Banner
            type="error"
            icon="bx-error-circle"
            title="Rent Payment Overdue"
            description={`${formatCurrency(firstOverdueRent.baseAmount, currency)} was due on ${new Date(firstOverdueRent.dueDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}. Pay now to avoid late fees.`}
            actions={
              onlinePaymentsEnabled
                ? [
                    {
                      label: t("payNow"),
                      onClick: () => setConfirmPayment(firstOverdueRent),
                      variant: "primary",
                    },
                  ]
                : []
            }
          />
        )}

        <PaymentMethodCard
          paymentMethod={paymentMethod}
          isLoading={isLoadingMethod}
          onUpdate={handleUpdateMethod}
          onAddCard={handleAddCard}
          onRemove={handleRemoveMethod}
          isUpdating={isUpdatingMethod}
          onlinePaymentsEnabled={onlinePaymentsEnabled}
        />

        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table<PaymentListItem>
              columns={columns}
              dataSource={payments}
              loading={isLoading}
              rowKey="pytuid"
              withHeader
              headerTitle={t("paymentHistory")}
              showRowNumbers
              customFilters={filters}
              emptyText={
                <EmptyState
                  icon={{ name: "bx-credit-card", variant: "boxicon" }}
                  title={t("noPayments")}
                  description="No payment records found for your account."
                />
              }
              pagination={{
                pageSize: 10,
                showSizeChanger: false,
                showTotal: (total) =>
                  `${total} payment${total !== 1 ? "s" : ""}`,
              }}
            />
          </Panel>
        </PanelsWrapper>
      </div>

      <PayConfirmModal
        payment={confirmPayment}
        paymentMethod={paymentMethod}
        currency={currency}
        isOpen={!!confirmPayment}
        onClose={() => setConfirmPayment(null)}
        onConfirm={handleConfirmPay}
        onPayWithCard={handlePayWithCard}
        isProcessing={isPaying}
        isRedirecting={isRedirecting}
        pmName={pmName}
      />
    </div>
  );
}
