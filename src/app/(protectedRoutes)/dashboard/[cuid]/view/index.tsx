import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Skeleton } from "@components/Skeleton";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { renderTruncatedText } from "@components/Utils";
import { PanelsWrapper, Panel } from "@components/Panel";
import { DashboardHero } from "@components/DashboardHero";
import { DEPARTMENT_NAV_ACCESS } from "@utils/permissions";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import type { IDashboardStats } from "@interfaces/metrics.interface";
import type { IInspectionListItem } from "@interfaces/inspection.interface";
import { IUserSubscription, ICurrentUser } from "@interfaces/auth.interface";
import type { MaintenanceListItem } from "@interfaces/maintenanceRequest.interface";
import type {
  PopulatedLeaseProperty,
  Lease,
} from "@interfaces/lease.interface";
import {
  MR_STATUS_BADGE_MAP,
  MR_PRIORITY_LABEL,
  MR_STATUS_LABEL,
} from "@utils/statusMaps";
import type {
  PendingRenewalRequest,
  PendingVacateRequest,
  ActiveOffboarding,
} from "@interfaces/offboarding.interface";
import {
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_BADGE,
  INSPECTION_TYPE_LABELS,
  INSPECTION_TYPE_BADGE,
} from "@components/Inspection/constants";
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

// v1.2: in-app messaging
// interface StaticMessage {
//   id: string;
//   from: string;
//   subject: string;
//   preview: string;
//   date: string;
//   unread: boolean;
// }

export interface DashboardViewProps {
  user: ICurrentUser | null | undefined;
  greeting: string;
  formattedDate: string;
  isLoading: boolean;
  isError: boolean;
  isSuperAdmin: boolean;
  isStaff: boolean;
  department: string;
  stats: IDashboardStats | undefined;
  subscription: IUserSubscription | null;
  paymentFlow: {
    requiresPayment: boolean;
    reason: string | null;
    gracePeriodEndsAt: string | null;
    daysUntilDowngrade: number | null;
  } | null;
  paymentProcessor: ICurrentUser["paymentProcessor"] | null;
  keyMetricCards: DashboardCard[];
  leaseHealthCards: DashboardCard[];
  cuid: string;
  recentMRs: MaintenanceListItem[];
  recentMRsLoading: boolean;
  hasGuestPassFeature: boolean;
  hasMaintenanceFeature: boolean;
  hasInspectionFeature: boolean;
  gpStats: {
    active: number;
    pending: number;
    used: number;
    unacknowledged: number;
  } | null;
  expiringLeases: Lease[];
  expiringLeasesLoading: boolean;
  upcomingInspections: IInspectionListItem[];
  upcomingInspectionsLoading: boolean;
  pendingVacateRequests: PendingVacateRequest[];
  pendingVacateLoading: boolean;
  pendingRenewalRequests: PendingRenewalRequest[];
  pendingRenewalLoading: boolean;
  activeOffboardings: ActiveOffboarding[];
  activeOffboardingsLoading: boolean;
}

function ViewAllLink({ href }: { href: string }) {
  const tc = useTranslations("common.actions");
  return (
    <Link href={href} className="dashboard-card__view-all">
      {tc("viewAll")} <Icon name="bx-right-arrow-alt" />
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
  department,
  stats,
  subscription,
  paymentFlow,
  paymentProcessor,
  keyMetricCards,
  leaseHealthCards,
  cuid,
  recentMRs,
  recentMRsLoading,
  hasGuestPassFeature,
  hasMaintenanceFeature,
  hasInspectionFeature,
  gpStats,
  expiringLeases,
  expiringLeasesLoading,
  upcomingInspections,
  upcomingInspectionsLoading,
  pendingVacateRequests,
  pendingVacateLoading,
  pendingRenewalRequests,
  pendingRenewalLoading,
  activeOffboardings,
  activeOffboardingsLoading,
}: DashboardViewProps) {
  const t = useTranslations("dashboard");
  const tc = useTranslations("common.actions");

  const mrColumns = useMemo<TableColumn<MaintenanceListItem>[]>(
    () => [
      {
        title: t("table.title"),
        dataIndex: "title",
        key: "title",
        render: (_val, row) => (
          <Link
            href={`/service_requests/${cuid}/${row.mruid}`}
            className="table-link"
          >
            {renderTruncatedText(row.title, "180px")}
          </Link>
        ),
      },
      {
        title: t("table.status"),
        dataIndex: "status",
        key: "status",
        render: (_val, row) =>
          row.invoice?.status === "paid" ? (
            <StatusBadge status="completed">Paid</StatusBadge>
          ) : row.invoice?.status === "approved" ? (
            <StatusBadge status="completed">Approved</StatusBadge>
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
        title: t("table.priority"),
        dataIndex: "priority",
        key: "priority",
        render: (_val, row) => {
          const priority =
            row.priority.toLowerCase() as keyof typeof MR_PRIORITY_LABEL;
          const label = MR_PRIORITY_LABEL[priority] ?? row.priority;
          return <PriorityBadge priority={priority}>{label}</PriorityBadge>;
        },
      },
      {
        title: t("table.submitted"),
        dataIndex: "createdAt",
        key: "createdAt",
        render: (_val, row) =>
          formatDate(row.createdAt, { displayFormat: "shortMonth" }),
      },
    ],
    [cuid, t]
  );

  // v1.2: in-app messaging
  // const messageColumns = useMemo<TableColumn<StaticMessage>[]>(
  //   () => [
  //     {
  //       title: t("table.from"),
  //       dataIndex: "from",
  //       key: "from",
  //       render: (_val, row) => (
  //         <span style={{ fontWeight: row.unread ? 600 : undefined }}>
  //           {row.from}
  //         </span>
  //       ),
  //     },
  //     {
  //       title: t("table.subject"),
  //       dataIndex: "subject",
  //       key: "subject",
  //       render: (_val, row) => (
  //         <span style={{ fontWeight: row.unread ? 600 : undefined }}>
  //           {row.subject}
  //         </span>
  //       ),
  //     },
  //     {
  //       title: t("table.date"),
  //       dataIndex: "date",
  //       key: "date",
  //       render: (_val, row) =>
  //         formatDate(row.date, { displayFormat: "shortMonth" }),
  //     },
  //   ],
  //   [t]
  // );

  const expiringLeaseColumns = useMemo<TableColumn<Lease>[]>(
    () => [
      {
        title: "Lease #",
        dataIndex: "leaseNumber",
        key: "leaseNumber",
        render: (_val, row) => (
          <Link href={`/leases/${cuid}/${row.luid}`} className="table-link">
            {row.leaseNumber}
          </Link>
        ),
      },
      {
        title: "Property",
        dataIndex: "property",
        key: "property",
        render: (_val, row) => {
          const { id, name, address } = row.property;
          let label = name || address || "—";
          if (id !== null && typeof id === "object") {
            const populated = id as PopulatedLeaseProperty;
            label = populated.name || populated.address?.fullAddress || "—";
          }
          return renderTruncatedText(label, "150px");
        },
      },
      {
        title: "End Date",
        dataIndex: "duration",
        key: "endDate",
        render: (_val, row) =>
          formatDate(row.duration.endDate, { displayFormat: "shortMonth" }),
      },
      {
        title: "Days Left",
        dataIndex: "daysUntilExpiry",
        key: "daysUntilExpiry",
        render: (val) => {
          const days = val as number | null | undefined;
          if (days == null) return "—";
          if (days <= 0)
            return <StatusBadge status="error">Expired</StatusBadge>;
          if (days <= 7)
            return <StatusBadge status="error">{days}d</StatusBadge>;
          return <StatusBadge status="warning">{days}d</StatusBadge>;
        },
      },
    ],
    [cuid]
  );

  const inspectionColumns = useMemo<TableColumn<IInspectionListItem>[]>(
    () => [
      {
        title: t("table.type"),
        dataIndex: "type",
        key: "type",
        render: (_val, row) => (
          <StatusBadge
            status={
              INSPECTION_TYPE_BADGE[
                row.type as keyof typeof INSPECTION_TYPE_BADGE
              ] ?? "pending"
            }
          >
            {INSPECTION_TYPE_LABELS[
              row.type as keyof typeof INSPECTION_TYPE_LABELS
            ] ?? row.type}
          </StatusBadge>
        ),
      },
      {
        title: t("table.property"),
        dataIndex: "propertyName",
        key: "propertyName",
        render: (_val, row) => {
          const label = row.propertyName || "—";
          const full = row.unitNumber ? `${label}, ${row.unitNumber}` : label;
          return renderTruncatedText(full, "150px");
        },
      },
      {
        title: t("table.status"),
        dataIndex: "status",
        key: "status",
        render: (_val, row) => (
          <StatusBadge
            status={
              INSPECTION_STATUS_BADGE[
                row.status as keyof typeof INSPECTION_STATUS_BADGE
              ] ?? "pending"
            }
          >
            {INSPECTION_STATUS_LABELS[
              row.status as keyof typeof INSPECTION_STATUS_LABELS
            ] ?? row.status}
          </StatusBadge>
        ),
      },
      {
        title: t("table.scheduled"),
        dataIndex: "scheduledDate",
        key: "scheduledDate",
        render: (_val, row) =>
          formatDate(row.scheduledDate, { displayFormat: "shortMonth" }),
      },
    ],
    [t]
  );

  const vacateColumns = useMemo<TableColumn<PendingVacateRequest>[]>(
    () => [
      {
        title: t("table.tenant"),
        dataIndex: "tenantName",
        key: "tenantName",
        render: (name: string) => renderTruncatedText(name || "—", "120px"),
      },
      {
        title: t("table.property"),
        dataIndex: "propertyName",
        key: "property",
        render: (name: string, row: PendingVacateRequest) => {
          const full = row.unitNumber
            ? `${name}, ${row.unitNumber}`
            : name || "—";
          return renderTruncatedText(full, "150px");
        },
      },
      {
        title: t("table.moveOut"),
        dataIndex: "requestedMoveOutDate",
        key: "moveOut",
        render: (date: string) =>
          date ? formatDate(date, { displayFormat: "shortMonth" }) : "—",
      },
      {
        title: t("table.action"),
        dataIndex: "luid",
        key: "action",
        render: (luid: string) => (
          <Link
            href={`/leases/${cuid}/${luid}`}
            className="btn btn-sm btn-outline"
          >
            {tc("review")}
          </Link>
        ),
      },
    ],
    [cuid, t, tc]
  );

  const renewalColumns = useMemo<TableColumn<PendingRenewalRequest>[]>(
    () => [
      {
        title: t("table.tenant"),
        dataIndex: "tenant",
        key: "tenant",
        render: (tenant: PendingRenewalRequest["tenant"]) =>
          renderTruncatedText(tenant?.fullName || "—", "120px"),
      },
      {
        title: t("table.property"),
        dataIndex: "property",
        key: "property",
        render: (property: PendingRenewalRequest["property"]) => {
          const full = property?.unitNumber
            ? `${property.name}, ${property.unitNumber}`
            : property?.name || "—";
          return renderTruncatedText(full, "150px");
        },
      },
      {
        title: t("table.requestedTerm"),
        dataIndex: "requestedTermMonths",
        key: "requestedTerm",
        render: (months: number) =>
          months ? t("table.termMonths", { count: months }) : "—",
      },
      {
        title: t("table.submitted"),
        dataIndex: "submittedAt",
        key: "submittedAt",
        render: (date: string) =>
          date ? formatDate(date, { displayFormat: "shortMonth" }) : "—",
      },
      {
        title: t("table.action"),
        dataIndex: "luid",
        key: "action",
        render: (luid: string) => (
          <Link
            href={`/leases/${cuid}/${luid}`}
            className="btn btn-sm btn-outline"
          >
            {tc("review")}
          </Link>
        ),
      },
    ],
    [cuid, t, tc]
  );

  const offboardingColumns = useMemo<TableColumn<ActiveOffboarding>[]>(
    () => [
      {
        title: t("table.tenant"),
        dataIndex: "tenantName",
        key: "tenantName",
        render: (name: string) => renderTruncatedText(name || "—", "120px"),
      },
      {
        title: t("table.property"),
        dataIndex: "propertyName",
        key: "property",
        render: (name: string, row: ActiveOffboarding) => {
          const full = row.unitNumber
            ? `${name}, ${row.unitNumber}`
            : name || "—";
          return renderTruncatedText(full, "150px");
        },
      },
      {
        title: t("table.step"),
        dataIndex: "currentStep",
        key: "step",
      },
      {
        title: t("table.status"),
        dataIndex: "status",
        key: "status",
        render: (status: string) => (
          <StatusBadge
            status={
              status === "in_progress"
                ? "in-progress"
                : status === "completed"
                  ? "completed"
                  : "pending"
            }
          >
            {status === "in_progress"
              ? "Active"
              : status === "completed"
                ? "Done"
                : "Pending"}
          </StatusBadge>
        ),
      },
    ],
    [t]
  );

  // ── Staff personal view (department-aware) ────────────────────────────────
  if (isStaff) {
    const firstName = user?.displayName?.split(" ")[0] || "there";
    const roleLabel =
      user?.employeeInfo?.jobTitle || user?.employeeInfo?.department || "Staff";

    const deptAccess = DEPARTMENT_NAV_ACCESS[department] || [];
    const showMaintenance =
      deptAccess.includes("service_requests") && hasMaintenanceFeature;
    const showVisitorPasses =
      deptAccess.includes("visitor_requests") && hasGuestPassFeature;
    const showPayments = deptAccess.includes("payments");
    const showMessages = false; // v1.2: in-app messaging

    return (
      <div className="page">
        <div className="page-content tm-dashboard">
          <DashboardHero name={firstName} subtitle={roleLabel} />

          {/* ── Stats bar (department-specific) ───────────────────── */}
          <div className="tm-dashboard__stats">
            {showMaintenance && (
              <>
                <div className="tm-dashboard__stat tm-dashboard__stat--active">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-wrench" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {stats?.maintenance.open ?? 0}
                    </span>
                    <span className="tm-dashboard__stat-label">
                      Open Requests
                    </span>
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
                    <span className="tm-dashboard__stat-label">
                      In Progress
                    </span>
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
              </>
            )}

            {showMaintenance && hasInspectionFeature && stats?.inspections && (
              <>
                <div className="tm-dashboard__stat tm-dashboard__stat--active">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-search-alt" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {stats.inspections.scheduled}
                    </span>
                    <span className="tm-dashboard__stat-label">
                      Scheduled Inspections
                    </span>
                  </div>
                </div>
                <div className="tm-dashboard__stat tm-dashboard__stat--invoice">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-loader-circle" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {stats.inspections.inProgress}
                    </span>
                    <span className="tm-dashboard__stat-label">
                      In Progress
                    </span>
                  </div>
                </div>
                <div className="tm-dashboard__stat tm-dashboard__stat--done">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-check-circle" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {stats.inspections.approved}
                    </span>
                    <span className="tm-dashboard__stat-label">Approved</span>
                  </div>
                </div>
              </>
            )}

            {showVisitorPasses && (
              <>
                <div className="tm-dashboard__stat tm-dashboard__stat--active">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-user-check" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {(gpStats?.active ?? 0) + (gpStats?.pending ?? 0)}
                    </span>
                    <span className="tm-dashboard__stat-label">
                      Expected Today
                    </span>
                  </div>
                </div>
                <div className="tm-dashboard__stat tm-dashboard__stat--invoice">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-shield-quarter" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {gpStats?.active ?? 0}
                    </span>
                    <span className="tm-dashboard__stat-label">
                      Active Passes
                    </span>
                  </div>
                </div>
                <div className="tm-dashboard__stat tm-dashboard__stat--done">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-log-in-circle" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {gpStats?.used ?? 0}
                    </span>
                    <span className="tm-dashboard__stat-label">Used Today</span>
                  </div>
                </div>
              </>
            )}

            {showPayments && (
              <>
                <div className="tm-dashboard__stat tm-dashboard__stat--invoice">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-time-five" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {stats?.payments.overdueCount ?? 0}
                    </span>
                    <span className="tm-dashboard__stat-label">
                      Overdue Payments
                    </span>
                  </div>
                </div>
                <div className="tm-dashboard__stat tm-dashboard__stat--active">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-dollar-circle" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {formatCurrency(stats?.payments.pendingAmount ?? 0)}
                    </span>
                    <span className="tm-dashboard__stat-label">
                      Pending Amount
                    </span>
                  </div>
                </div>
                <div className="tm-dashboard__stat tm-dashboard__stat--done">
                  <div className="tm-dashboard__stat-icon">
                    <Icon name="bx-check-circle" />
                  </div>
                  <div className="tm-dashboard__stat-body">
                    <span className="tm-dashboard__stat-value">
                      {stats?.payments.onTimeRate
                        ? `${stats.payments.onTimeRate.toFixed(0)}%`
                        : "—"}
                    </span>
                    <span className="tm-dashboard__stat-label">
                      On-Time Rate
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ── Content sections ───────────────────────────────────── */}
          <div className="tm-dashboard__grid">
            {/* Recent Service Requests — only for departments with SR access */}
            {showMaintenance && (
              <div className="tm-dashboard__section">
                <div className="tm-dashboard__section-header">
                  <span className="tm-dashboard__section-title">
                    <Icon name="bx-list-ul" />
                    {t("sections.recentServiceRequests")}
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
                      <p>{t("sections.noServiceRequestsYet")}</p>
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
            )}

            {/* Recent Guest Passes — only for departments with visitor access */}
            {showVisitorPasses && (
              <div className="tm-dashboard__section">
                <div className="tm-dashboard__section-header">
                  <span className="tm-dashboard__section-title">
                    <Icon name="bx-user-check" />
                    Expected Visitors
                  </span>
                </div>
                <div className="tm-dashboard__section-body">
                  <div className="tm-dashboard__empty">
                    <Icon name="bx-user-check" />
                    <p>
                      <Link
                        href={`/visitor_requests/${cuid}`}
                        className="table-link"
                      >
                        View Visitor Dashboard →
                      </Link>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Messages — only for departments with messages access */}
            {showMessages && (
              <div
                className={`tm-dashboard__section${!showMaintenance && !showVisitorPasses ? " tm-dashboard__section--full" : ""}`}
              >
                <div className="tm-dashboard__section-header">
                  <span className="tm-dashboard__section-title">
                    <Icon name="bx-message-square-dots" />
                    {t("sections.recentMessages")}
                  </span>
                </div>
                <div className="tm-dashboard__section-body">
                  <div className="tm-dashboard__empty">
                    <Icon name="bx-message" />
                    <p>No messages</p>
                  </div>
                </div>
              </div>
            )}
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
              {tc("addProperty")}
            </Link>
          ) : null
        }
      />

      {isError && (
        <EmptyState
          type="error"
          title={t("couldNotLoad")}
          description={t("couldNotLoadDescription")}
        />
      )}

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

      {(expiringLeases.length > 0 || expiringLeasesLoading) && (
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table
              tableVariant="alt-2"
              columns={expiringLeaseColumns}
              dataSource={expiringLeases}
              rowKey="luid"
              loading={expiringLeasesLoading}
              withHeader
              headerTitle={t("sections.expiringLeases")}
              pagination={false}
              emptyText={
                <EmptyState
                  type="info"
                  title={t("sections.noData")}
                  description={t("sections.noExpiringLeases")}
                />
              }
            />
          </Panel>
        </PanelsWrapper>
      )}

      {isSuperAdmin && (
        <section className="dashboard-section">
          <CardGrid className="dashboard-insights dashboard-insights--3col">
            <Card
              label={t("cards.subscriptionPlan")}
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
                  : t("sub.noActivePlan")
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
                    {tc("manage")} <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
            <Card
              label={t("cards.payoutAccount")}
              value={
                paymentProcessor
                  ? paymentProcessor.chargesEnabled
                    ? "Active"
                    : t("sub.pendingSetup")
                  : t("sub.notConnected")
              }
              icon={<Icon name="bx-transfer" />}
              subText={
                paymentProcessor?.isSetup
                  ? paymentProcessor.payoutsEnabled
                    ? t("sub.payoutsEnabled")
                    : t("sub.payoutsNotEnabled")
                  : t("sub.payoutNotConfigured")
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
                    {t("viewPayouts")} <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
            <Card
              label={t("cards.billingStatus")}
              value={
                paymentFlow?.requiresPayment
                  ? t("sub.actionRequired")
                  : t("sub.upToDate")
              }
              icon={<Icon name="bx-credit-card" />}
              subText={
                paymentFlow?.daysUntilDowngrade != null
                  ? t("sub.daysUntilDowngrade", {
                      count: paymentFlow!.daysUntilDowngrade,
                    })
                  : paymentFlow?.requiresPayment
                    ? (paymentFlow!.reason ?? t("sub.paymentNeeded"))
                    : t("sub.noIssues")
              }
              color={
                !paymentFlow?.requiresPayment
                  ? "success"
                  : paymentFlow!.reason === "expired"
                    ? "danger"
                    : "warning"
              }
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/client/${user.client.cuid}/account_settings`}
                    className="dashboard-card__view-all"
                  >
                    {t("billing")} <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
          </CardGrid>
        </section>
      )}

      {!isStaff &&
        (pendingRenewalRequests.length > 0 || pendingRenewalLoading) && (
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table
                tableVariant="alt-2"
                columns={renewalColumns}
                dataSource={pendingRenewalRequests}
                rowKey="luid"
                loading={pendingRenewalLoading}
                withHeader
                headerTitle={t("sections.pendingRenewalRequests")}
                pagination={false}
                emptyText={
                  <EmptyState
                    type="info"
                    title={t("sections.noRenewalRequests")}
                    description={t("sections.noRenewalRequestsDesc")}
                  />
                }
              />
            </Panel>
          </PanelsWrapper>
        )}

      {!isStaff &&
        (pendingVacateRequests.length > 0 ||
          activeOffboardings.length > 0 ||
          pendingVacateLoading ||
          activeOffboardingsLoading) && (
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table
                tableVariant="alt-2"
                columns={vacateColumns}
                dataSource={pendingVacateRequests}
                rowKey="luid"
                loading={pendingVacateLoading}
                withHeader
                headerTitle={t("sections.pendingVacateRequests")}
                pagination={false}
                emptyText={
                  <EmptyState
                    type="info"
                    title={t("sections.noVacateRequests")}
                    description={t("sections.noVacateRequestsDesc")}
                  />
                }
              />
            </Panel>

            <Panel variant="alt-2">
              <Table
                tableVariant="alt-2"
                columns={offboardingColumns}
                dataSource={activeOffboardings}
                rowKey="luid"
                loading={activeOffboardingsLoading}
                withHeader
                headerTitle={t("sections.activeOffboardings")}
                pagination={false}
                emptyText={
                  <EmptyState
                    type="info"
                    title={t("sections.noOffboardings")}
                    description={t("sections.noOffboardingsDesc")}
                  />
                }
              />
            </Panel>
          </PanelsWrapper>
        )}

      {(hasMaintenanceFeature || hasInspectionFeature) && (
        <PanelsWrapper>
          {hasMaintenanceFeature && (
            <Panel variant="alt-2">
              <Table
                tableVariant="alt-2"
                columns={mrColumns}
                dataSource={recentMRs}
                rowKey="mruid"
                loading={recentMRsLoading}
                withHeader
                headerTitle={t("sections.recentServiceRequests")}
                pagination={false}
                emptyText={
                  <EmptyState
                    type="info"
                    title={t("sections.noData")}
                    description={t("sections.noServiceRequestsYet")}
                  />
                }
              />
            </Panel>
          )}

          {hasInspectionFeature && (
            <Panel variant="alt-2">
              <Table
                tableVariant="alt-2"
                columns={inspectionColumns}
                dataSource={upcomingInspections}
                rowKey="iuid"
                loading={upcomingInspectionsLoading}
                withHeader
                headerTitle={t("sections.upcomingInspections")}
                pagination={false}
                emptyText={
                  <EmptyState
                    type="info"
                    title={t("sections.noData")}
                    description={t("sections.noUpcomingInspections")}
                  />
                }
              />
            </Panel>
          )}
        </PanelsWrapper>
      )}
    </div>
  );
}
