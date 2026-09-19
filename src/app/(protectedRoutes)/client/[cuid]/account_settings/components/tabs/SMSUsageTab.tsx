"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { Card } from "@components/Cards/card";
import { useSMSLogs } from "@hooks/useSMSLogs";
import { useSMSQuota } from "@hooks/useSMSQuota";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import { CardGrid } from "@components/Cards/card/CardGrid";
import type { IClient } from "@interfaces/client.interface";
import { StatusBadge } from "@components/Badge/StatusBadge";
import { FormSection } from "@components/FormLayout/formSection";
import { formatDate as sharedFormatDate } from "@utils/dateFormatter";
import type {
  ISMSLogsResponse,
  IQuotaStatus,
  SMSStatus,
  ISMSLog,
} from "@interfaces/sms.interface";

interface SMSUsageTabProps {
  clientInfo: IClient;
}

const TYPE_CONFIG: Record<
  string,
  {
    label: string;
    icon: string;
    color: "warning" | "success" | "info" | "primary";
  }
> = {
  maintenance_update: {
    label: "Maintenance Updates",
    icon: "bxs-wrench",
    color: "warning",
  },
  lease_reminder: {
    label: "Lease Reminders",
    icon: "bxs-file",
    color: "success",
  },
  otp: { label: "Verification OTPs", icon: "bxs-phone", color: "info" },
  system: { label: "System Messages", icon: "bxs-cog", color: "primary" },
  visitor_pass: {
    label: "Visitor Passes",
    icon: "bxs-id-card",
    color: "primary",
  },
};

const STATUS_MAP: Record<
  SMSStatus,
  "success" | "active" | "error" | "warning"
> = {
  delivered: "success",
  sent: "active",
  failed: "error",
  queued: "warning",
};

function maskPhone(phone: string): string {
  if (!phone || phone.length < 4) return phone;
  return `***-${phone.slice(-4)}`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getProgressColorClass(percent: number): string {
  if (percent >= 90) return "progress-bar-container--danger";
  if (percent >= 60) return "progress-bar-container--warning";
  return "progress-bar-container--success";
}

function getProgressBarColor(percent: number): string {
  if (percent >= 90)
    return "var(--color-danger-h), var(--color-danger-s), var(--color-danger-l)";
  if (percent >= 60)
    return "var(--color-warning-h), var(--color-warning-s), var(--color-warning-l)";
  return "var(--color-success-h), var(--color-success-s), var(--color-success-l)";
}

function formatResetDate(dateStr: string): string {
  return sharedFormatDate(dateStr, { displayFormat: "full" });
}

const LOG_COLUMNS: TableColumn<ISMSLog>[] = [
  {
    title: "Date",
    dataIndex: "sentAt",
    key: "sentAt",
    width: 160,
    render: (val: string) => formatDate(val),
  },
  {
    title: "Type",
    dataIndex: "messageType",
    key: "messageType",
    width: 160,
    render: (val: string) => TYPE_CONFIG[val]?.label || val,
  },
  {
    title: "Phone",
    dataIndex: "recipientPhone",
    key: "recipientPhone",
    width: 100,
    render: (val: string) => maskPhone(val),
  },
  {
    title: "Status",
    dataIndex: "status",
    key: "status",
    width: 110,
    render: (status: SMSStatus) => (
      <StatusBadge status={STATUS_MAP[status]}>{status}</StatusBadge>
    ),
  },
];

export const SMSUsageTab: React.FC<SMSUsageTabProps> = ({ clientInfo }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const cuid = clientInfo.cuid;

  const { data: quotaData, isLoading: quotaLoading } = useSMSQuota(cuid);
  const { data: logsData, isLoading: logsLoading } = useSMSLogs(cuid, {
    page: currentPage,
    limit: pageSize,
  });

  if (quotaLoading) {
    return <Loading size="regular" description="Loading SMS usage..." />;
  }

  const quota = quotaData as unknown as IQuotaStatus | undefined;
  const logs = logsData as unknown as ISMSLogsResponse | undefined;
  const logItems = logs?.items || [];
  const pagination = logs?.pagination;

  if (!quota) {
    return (
      <Banner
        type="info"
        icon="bx-info-circle"
        title="SMS not available"
        description="SMS messaging is not available on your current plan."
      />
    );
  }

  const deliveredCount = logItems.filter(
    (l) => l.status === "delivered"
  ).length;
  const totalLogs = logItems.length;
  const deliveryRate =
    totalLogs > 0 ? Math.round((deliveredCount / totalLogs) * 100) : 0;

  // Build usage-by-type from logs
  const byType: Record<string, number> = {};
  logItems.forEach((log) => {
    byType[log.messageType] = (byType[log.messageType] || 0) + 1;
  });

  return (
    <div className="resource-form">
      {quota.percentUsed >= 80 && (
        <Banner
          type={quota.percentUsed >= 100 ? "error" : "warning"}
          icon={quota.percentUsed >= 100 ? "bx-x-circle" : "bx-error"}
          title={
            quota.percentUsed >= 100
              ? "SMS quota exhausted"
              : "Approaching quota limit"
          }
          description={
            quota.percentUsed >= 100
              ? `Your monthly SMS quota has been fully used (${quota.limit}/${quota.limit}). SMS sending is paused until your next billing cycle resets on ${formatResetDate(quota.resetDate)}.`
              : `You've used ${quota.percentUsed}% of your monthly SMS allowance. Consider upgrading for more capacity.`
          }
          actions={[]}
        />
      )}

      <CardGrid cols={4}>
        <Card
          label="Sent This Month"
          value={quota.quotaUsed}
          color="primary"
          icon={<Icon name="bx-send" />}
        />
        <Card
          label="Remaining"
          value={quota.remainingQuota}
          color="success"
          icon={<Icon name="bx-check-circle" />}
        />
        <Card
          label="Monthly Limit"
          value={quota.limit}
          color="info"
          icon={<Icon name="bx-target-lock" />}
        />
        <Card
          label="Delivery Rate"
          value={`${deliveryRate}%`}
          color="success"
          icon={<Icon name="bx-bar-chart-alt-2" />}
        />
      </CardGrid>

      <FormSection
        title="Quota Usage"
        description={`Resets on ${formatResetDate(quota.resetDate)} (billing cycle)`}
      >
        <div
          className={`progress-bar-container ${getProgressColorClass(quota.percentUsed)}`}
          style={{ height: "1.2rem" }}
        >
          <div
            className="progress-bar"
            style={{
              width: `${Math.min(quota.percentUsed, 100)}%`,
              backgroundColor: `hsla(${getProgressBarColor(quota.percentUsed)}, 1)`,
            }}
          />
        </div>
        <p style={{ marginTop: "0.8rem", fontSize: "1.3rem" }}>
          <strong>{quota.quotaUsed}</strong> of <strong>{quota.limit}</strong>{" "}
          SMS used ({quota.percentUsed}%)
        </p>
      </FormSection>

      <FormSection title="Usage by Type">
        <CardGrid cols={4}>
          {Object.entries(TYPE_CONFIG).map(([key, config]) => (
            <Card
              key={key}
              label={config.label}
              value={byType[key] || 0}
              subText="messages"
              variant="compact"
              color={config.color}
              icon={<Icon name={config.icon} />}
            />
          ))}
        </CardGrid>
      </FormSection>

      <FormSection title="Recent Activity" collapsable defaultCollapsed={false}>
        <Table<ISMSLog>
          rowKey="smsuid"
          columns={LOG_COLUMNS}
          dataSource={logItems}
          loading={logsLoading}
          emptyText={
            <EmptyState
              icon={{ name: "bx-message-dots", variant: "boxicon" }}
              title="No SMS activity yet"
              description="SMS usage records will appear here once messages are sent."
            />
          }
          pagination={{
            current: currentPage,
            pageSize,
            total: pagination?.total || 0,
            onChange: (page) => setCurrentPage(page),
          }}
        />
      </FormSection>
    </div>
  );
};
