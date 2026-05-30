import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "@components/Icon";
import { StatusBadge } from "@components/Badge";
import { Skeleton } from "@components/Skeleton";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import type { IDashboardStats } from "@interfaces/metrics.interface";
import { IUserSubscription, ICurrentUser } from "@interfaces/auth.interface";
import type { MaintenanceListItem } from "@interfaces/maintenanceRequest.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  MR_STATUS_BADGE_MAP,
  MR_PRIORITY_LABEL,
  MR_STATUS_LABEL,
} from "@utils/statusMaps";

interface DashboardCard {
  id: string;
  label: string;
  value: string | number;
  icon: React.ReactNode;
  subText?: string;
  href: string;
  color?:
    | "default"
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "revenue"
    | "info";
}

interface StaticMessage {
  id: string;
  from: string;
  subject: string;
  preview: string;
  date: string;
  unread: boolean;
}

export interface DashboardViewProps {
  user: ICurrentUser | null | undefined;
  greeting: string;
  formattedDate: string;
  isLoading: boolean;
  isError: boolean;
  isSuperAdmin: boolean;
  isStaff: boolean;
  stats: IDashboardStats | undefined;
  subscription: IUserSubscription | null;
  paymentProcessor: ICurrentUser["paymentProcessor"] | null;
  keyMetricCards: DashboardCard[];
  leaseHealthCards: DashboardCard[];
  cuid: string;
  recentMRs: MaintenanceListItem[];
  recentMRsLoading: boolean;
  staticMessages: StaticMessage[];
}

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function ViewAllLink({ href }: { href: string }) {
  return (
    <Link href={href} className="dashboard-card__view-all">
      View all <Icon name="bx-right-arrow-alt" />
    </Link>
  );
}

export function DashboardView({
  user,
  greeting,
  formattedDate,
  isLoading,
  isError,
  isSuperAdmin,
  isStaff,
  stats,
  subscription,
  paymentProcessor,
  keyMetricCards,
  leaseHealthCards,
  cuid,
  recentMRs,
  recentMRsLoading,
  staticMessages,
}: DashboardViewProps) {
  const mrColumns = useMemo<TableColumn<MaintenanceListItem>[]>(
    () => [
      {
        title: "Title",
        dataIndex: "title",
        key: "title",
        render: (_val, row) => (
          <Link
            href={`/service_requests/${cuid}/${row.mruid}`}
            className="table-link"
          >
            {row.title}
          </Link>
        ),
      },
      {
        title: "Status",
        dataIndex: "status",
        key: "status",
        render: (_val, row) =>
          row.invoice?.status === "paid" ? (
            <StatusBadge status="completed">Invoice Paid</StatusBadge>
          ) : row.invoice?.status === "approved" ? (
            <StatusBadge status="completed">Invoice Approved</StatusBadge>
          ) : (
            <StatusBadge
              status={
                MR_STATUS_BADGE_MAP[
                  row.status as keyof typeof MR_STATUS_BADGE_MAP
                ] ?? "pending"
              }
            >
              {MR_STATUS_LABEL[row.status as keyof typeof MR_STATUS_LABEL] ??
                row.status}
            </StatusBadge>
          ),
      },
      {
        title: "Priority",
        dataIndex: "priority",
        key: "priority",
        render: (_val, row) =>
          MR_PRIORITY_LABEL[row.priority as keyof typeof MR_PRIORITY_LABEL] ??
          row.priority,
      },
      {
        title: "Submitted",
        dataIndex: "createdAt",
        key: "createdAt",
        render: (_val, row) =>
          formatDate(row.createdAt, { displayFormat: "shortMonth" }),
      },
    ],
    [cuid]
  );

  const messageColumns = useMemo<TableColumn<StaticMessage>[]>(
    () => [
      {
        title: "From",
        dataIndex: "from",
        key: "from",
        render: (_val, row) => (
          <span style={{ fontWeight: row.unread ? 600 : undefined }}>
            {row.from}
          </span>
        ),
      },
      {
        title: "Subject",
        dataIndex: "subject",
        key: "subject",
        render: (_val, row) => (
          <span style={{ fontWeight: row.unread ? 600 : undefined }}>
            {row.subject}
          </span>
        ),
      },
      {
        title: "Date",
        dataIndex: "date",
        key: "date",
        render: (_val, row) =>
          formatDate(row.date, { displayFormat: "shortMonth" }),
      },
    ],
    []
  );

  // ── Staff personal view ──────────────────────────────────────────────────
  if (isStaff) {
    const firstName = user?.displayName?.split(" ")[0] || "there";
    const roleLabel =
      user?.employeeInfo?.jobTitle ||
      user?.employeeInfo?.department ||
      "Staff";

    return (
      <div className="page">
        <div className="page-content tm-dashboard">
          {/* Hero */}
          <div className="tm-dashboard__hero">
            <div className="tm-dashboard__hero-left">
              <span className="tm-dashboard__hero-greeting">{greeting}</span>
              <span className="tm-dashboard__hero-name">{firstName}</span>
              <span className="tm-dashboard__hero-sub">{roleLabel}</span>
            </div>
            <div className="tm-dashboard__hero-avatar">
              {initials(firstName)}
            </div>
          </div>

          {/* Stats */}
          <div className="tm-dashboard__stats">
            <div className="tm-dashboard__stat tm-dashboard__stat--active">
              <div className="tm-dashboard__stat-icon">
                <Icon name="bx-wrench" />
              </div>
              <div className="tm-dashboard__stat-body">
                <span className="tm-dashboard__stat-value">
                  {stats?.maintenance.open ?? 0}
                </span>
                <span className="tm-dashboard__stat-label">Open Requests</span>
              </div>
            </div>
            <div className="tm-dashboard__stat tm-dashboard__stat--invoice">
              <div className="tm-dashboard__stat-icon">
                <Icon name="bx-loader-circle" />
              </div>
              <div className="tm-dashboard__stat-body">
                <span className="tm-dashboard__stat-value">
                  {stats?.maintenance.inProgress ?? 0}
                </span>
                <span className="tm-dashboard__stat-label">In Progress</span>
              </div>
            </div>
            <div className="tm-dashboard__stat tm-dashboard__stat--done">
              <div className="tm-dashboard__stat-icon">
                <Icon name="bx-check-circle" />
              </div>
              <div className="tm-dashboard__stat-body">
                <span className="tm-dashboard__stat-value">
                  {stats?.maintenance.completed ?? 0}
                </span>
                <span className="tm-dashboard__stat-label">Completed</span>
              </div>
            </div>
          </div>

          {/* Two-column grid */}
          <div className="tm-dashboard__grid">
            {/* Recent Service Requests */}
            <div className="tm-dashboard__section">
              <div className="tm-dashboard__section-header">
                <span className="tm-dashboard__section-title">
                  <Icon name="bx-list-ul" />
                  Recent Service Requests
                </span>
                {recentMRs.length > 0 && (
                  <span className="tm-dashboard__section-badge">
                    {recentMRs.length}
                  </span>
                )}
              </div>
              <div className="tm-dashboard__section-body">
                {recentMRs.length === 0 && !recentMRsLoading ? (
                  <div className="tm-dashboard__empty">
                    <Icon name="bx-briefcase" />
                    <p>No service requests yet</p>
                  </div>
                ) : (
                  recentMRs.map((mr) => (
                    <div key={mr.mruid} className="tm-dashboard__job">
                      <div className="tm-dashboard__job-icon">
                        <Icon name="bx-wrench" />
                      </div>
                      <div className="tm-dashboard__job-body">
                        <span className="tm-dashboard__job-title">
                          <Link
                            href={`/service_requests/${cuid}/${mr.mruid}`}
                            className="table-link"
                          >
                            {mr.title}
                          </Link>
                        </span>
                        <span className="tm-dashboard__job-meta">
                          {mr.propertyAddress ?? "—"}
                        </span>
                      </div>
                      <div className="tm-dashboard__job-right">
                        <StatusBadge
                          status={
                            MR_STATUS_BADGE_MAP[
                              mr.status as keyof typeof MR_STATUS_BADGE_MAP
                            ] ?? "pending"
                          }
                        >
                          {MR_STATUS_LABEL[
                            mr.status as keyof typeof MR_STATUS_LABEL
                          ] ?? mr.status}
                        </StatusBadge>
                        <span className="tm-dashboard__job-date">
                          {formatDate(mr.createdAt, {
                            displayFormat: "relative",
                          })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Messages — full width */}
            <div className="tm-dashboard__section tm-dashboard__section--full">
              <div className="tm-dashboard__section-header">
                <span className="tm-dashboard__section-title">
                  <Icon name="bx-message-square-dots" />
                  Messages
                </span>
                {staticMessages.filter((m) => m.unread).length > 0 && (
                  <span className="tm-dashboard__section-badge">
                    {staticMessages.filter((m) => m.unread).length} unread
                  </span>
                )}
              </div>
              <div className="tm-dashboard__section-body">
                {staticMessages.length === 0 ? (
                  <div className="tm-dashboard__empty">
                    <Icon name="bx-message" />
                    <p>No messages</p>
                  </div>
                ) : (
                  staticMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`tm-dashboard__msg${msg.unread ? " tm-dashboard__msg--unread" : ""}`}
                    >
                      <div className="tm-dashboard__msg-avatar-wrap">
                        <div className="tm-dashboard__msg-avatar">
                          {initials(msg.from)}
                        </div>
                        {msg.unread && (
                          <div className="tm-dashboard__msg-dot" />
                        )}
                      </div>
                      <div className="tm-dashboard__msg-body">
                        <div className="tm-dashboard__msg-top">
                          <span className="tm-dashboard__msg-sender">
                            {msg.from}
                          </span>
                          <span className="tm-dashboard__msg-time">
                            {formatDate(msg.date, {
                              displayFormat: "relative",
                            })}
                          </span>
                        </div>
                        <span className="tm-dashboard__msg-preview">
                          {msg.preview}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page admin-dashboard">
      <PageHeader
        title={`${greeting}, ${user?.displayName?.split(" ")[0] || "there"}!`}
        subtitle={formattedDate}
        headerBtn={
          user?.client?.cuid ? (
            <Link
              className="btn btn-primary"
              href={`/properties/${user.client.cuid}/new`}
            >
              <Icon name="bx-plus-circle" />
              Add Property
            </Link>
          ) : null
        }
      />

      {isError && (
        <EmptyState
          type="error"
          title="Could not load dashboard"
          description="Check your connection and refresh the page."
        />
      )}

      {/* ── Row 1: Key metrics ─────────────────────────────────────────── */}
      <section className="dashboard-section">
        <Skeleton
          type="card"
          active={isLoading}
          loading={isLoading}
          paragraph={{ rows: 1 }}
        >
          <CardGrid className="dashboard-insights">
            {keyMetricCards.map((card) => (
              <Card
                key={card.id}
                label={card.label}
                value={card.value}
                icon={card.icon}
                subText={card.subText}
                color={card.color}
                description={<ViewAllLink href={card.href} />}
              />
            ))}
          </CardGrid>
        </Skeleton>
      </section>

      {/* ── Row 2: Lease health ────────────────────────────────────────── */}
      <section className="dashboard-section">
        <Skeleton
          type="card"
          active={isLoading}
          loading={isLoading}
          paragraph={{ rows: 1 }}
        >
          <CardGrid className="dashboard-insights dashboard-insights--3col">
            {leaseHealthCards.map((card) => (
              <Card
                key={card.id}
                label={card.label}
                value={card.value}
                icon={card.icon}
                subText={card.subText}
                color={card.color}
                description={<ViewAllLink href={card.href} />}
              />
            ))}
          </CardGrid>
        </Skeleton>
      </section>

      {/* ── Row 3: Super-admin billing & account health ───────────────── */}
      {isSuperAdmin && (
        <section className="dashboard-section">
          <CardGrid className="dashboard-insights dashboard-insights--3col">
            <Card
              label="Subscription Plan"
              value={
                subscription
                  ? subscription.plan.name.charAt(0).toUpperCase() +
                    subscription.plan.name.slice(1)
                  : "—"
              }
              icon={<Icon name="bx-badge-check" />}
              subText={
                subscription
                  ? `${subscription.plan.status} · ${subscription.plan.billingInterval}`
                  : "No active plan"
              }
              color={
                subscription?.plan.status === "active"
                  ? "success"
                  : subscription?.plan.status === "inactive" ||
                      subscription?.plan.status === "expired"
                    ? "danger"
                    : "warning"
              }
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/client/${user.client.cuid}/account_settings`}
                    className="dashboard-card__view-all"
                  >
                    Manage <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
            <Card
              label="Payout Account"
              value={
                paymentProcessor
                  ? paymentProcessor.chargesEnabled
                    ? "Active"
                    : "Pending setup"
                  : "Not connected"
              }
              icon={<Icon name="bx-transfer" />}
              subText={
                paymentProcessor?.isSetup
                  ? paymentProcessor.payoutsEnabled
                    ? "Payouts enabled"
                    : "Payouts not yet enabled"
                  : "Stripe Connect not configured"
              }
              color={
                paymentProcessor?.chargesEnabled
                  ? "success"
                  : paymentProcessor?.isSetup
                    ? "warning"
                    : "default"
              }
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/payments/${user.client.cuid}`}
                    className="dashboard-card__view-all"
                  >
                    View payouts <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
            <Card
              label="Billing Status"
              value={
                subscription?.paymentFlow?.requiresPayment
                  ? "Action required"
                  : "Up to date"
              }
              icon={<Icon name="bx-credit-card" />}
              subText={
                subscription?.paymentFlow?.daysUntilDowngrade != null
                  ? `${subscription.paymentFlow.daysUntilDowngrade}d until downgrade`
                  : subscription?.paymentFlow?.requiresPayment
                    ? (subscription.paymentFlow.reason ?? "Payment needed")
                    : "No issues"
              }
              color={
                !subscription?.paymentFlow?.requiresPayment
                  ? "success"
                  : subscription.paymentFlow.reason === "expired"
                    ? "danger"
                    : "warning"
              }
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/client/${user.client.cuid}/account_settings`}
                    className="dashboard-card__view-all"
                  >
                    Billing <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
          </CardGrid>
        </section>
      )}

      {/* ── Row 4: Recent activity ─────────────────────────────────────── */}
      <PanelsWrapper>
        <Panel>
          <PanelHeader
            headerTitleComponent={
              <div className="dashboard-panel__header">
                <span>Recent Service Requests</span>
                <Link
                  href={`/service_requests/${cuid}`}
                  className="dashboard-card__view-all"
                >
                  View all <Icon name="bx-right-arrow-alt" />
                </Link>
              </div>
            }
          />
          <PanelContent>
            <Skeleton
              type="default"
              active={recentMRsLoading}
              loading={recentMRsLoading}
            >
              {recentMRs.length > 0 ? (
                <Table
                  columns={mrColumns}
                  dataSource={recentMRs}
                  rowKey="mruid"
                  pagination={false}
                />
              ) : (
                !recentMRsLoading && (
                  <EmptyState
                    type="info"
                    title="No requests"
                    description="No service requests recorded yet."
                  />
                )
              )}
            </Skeleton>
          </PanelContent>
        </Panel>

        <Panel>
          <PanelHeader
            headerTitleComponent={
              <div className="dashboard-panel__header">
                <span>Recent Messages</span>
                <span className="dashboard-card__view-all--muted">
                  Coming soon
                </span>
              </div>
            }
          />
          <PanelContent>
            <Table
              columns={messageColumns}
              dataSource={staticMessages}
              rowKey="id"
              pagination={false}
            />
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  );
}
