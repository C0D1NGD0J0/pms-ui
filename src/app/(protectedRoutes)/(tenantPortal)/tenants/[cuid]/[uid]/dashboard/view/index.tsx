import Link from "next/link";
import { useRouter } from "next/navigation";
import { authService } from "@services/auth";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import { PageHeader } from "@components/PageElements/Header";
import { PaymentListItem } from "@interfaces/payment.interface";
import { LeaseStatusEnum, LeaseListItem } from "@interfaces/lease.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

const STATUS_BADGE_MAP: Record<
  string,
  { status: "active" | "inactive" | "warning" | "in-progress" | "completed" | "error"; label: string }
> = {
  [LeaseStatusEnum.ACTIVE]: { status: "active", label: "Active" },
  [LeaseStatusEnum.PENDING_SIGNATURE]: { status: "warning", label: "Pending Signature" },
  [LeaseStatusEnum.DRAFT]: { status: "inactive", label: "Draft" },
  [LeaseStatusEnum.EXPIRED]: { status: "completed", label: "Expired" },
  [LeaseStatusEnum.TERMINATED]: { status: "error", label: "Terminated" },
  [LeaseStatusEnum.CANCELLED]: { status: "error", label: "Cancelled" },
};

interface TenantDashboardViewProps {
  isLoading: boolean;
  firstName: string;
  cuid: string;
  uid: string;
  activeLease: LeaseListItem | undefined;
  firstPendingPayment: PaymentListItem | null | undefined;
  metrics:
    | {
        totalRentPaid?: number;
        onTimePaymentRate?: number;
        averagePaymentDelay?: number;
        totalMaintenanceRequests?: number;
      }
    | undefined;
}

export function TenantDashboardView({
  isLoading,
  firstName,
  cuid,
  uid,
  activeLease,
  firstPendingPayment,
  metrics,
}: TenantDashboardViewProps) {
  const router = useRouter();
  const { openNotification } = useNotification();

  const handleSetupPayment = async () => {
    try {
      const successUrl = `${window.location.origin}/tenants/${cuid}/${uid}/dashboard?payment_setup=complete`;
      const cancelUrl = `${window.location.origin}/tenants/${cuid}/${uid}/dashboard`;
      const result = await authService.setupPaymentIntent(cuid, successUrl, cancelUrl);
      if (result?.url) {
        window.location.href = result.url;
      } else {
        router.push(`/tenants/${cuid}/${uid}/payments`);
      }
    } catch (error: any) {
      openNotification(
        "error",
        "Payment Setup Failed",
        error?.response?.data?.message || error?.message || "Failed to set up payment. Please try again.",
      );
    }
  };

  if (isLoading) {
    return <Loading description="Loading your dashboard..." size="regular" />;
  }

  const badge = activeLease
    ? (STATUS_BADGE_MAP[activeLease.status] ?? { status: "inactive" as const, label: activeLease.status })
    : null;

  return (
    <div className="page tenant-portal-dashboard">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        subtitle="Here's a summary of your tenancy"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <CardGrid cols={4}>
          <Card
            label="Total Rent Paid"
            value={formatCurrency(metrics?.totalRentPaid || 0)}
            color="success"
            icon={<i className="bx bx-dollar-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="On-Time Rate"
            value={`${metrics?.onTimePaymentRate || 0}%`}
            color="success"
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "Payment reliability", direction: "neutral" }}
          />
          <Card
            label="Avg Payment Delay"
            value={`${metrics?.averagePaymentDelay || 0} days`}
            icon={<i className="bx bx-time" />}
            trend={{ value: "Average delay", direction: "neutral" }}
          />
          <Card
            label="Maintenance Requests"
            value={metrics?.totalMaintenanceRequests ?? 0}
            icon={<i className="bx bx-wrench" />}
            trend={{ value: "All time", direction: "neutral" }}
          />
        </CardGrid>

        {firstPendingPayment && (
          <div className="alert alert-warning mb-4">
            <div className="alert-content">
              <strong>
                <i className="bx bx-credit-card mr-1" />
                First Payment Due
              </strong>
              <p>
                Your first payment of{" "}
                <strong>{formatCurrency(firstPendingPayment.baseAmount, activeLease?.currency)}</strong>{" "}
                is due on {formatDate(firstPendingPayment.dueDate, { displayFormat: "shortMonth" })}.
                Set up your payment method to get started.
              </p>
            </div>
            <Button
              label="Set Up Payment & Pay"
              className="btn btn-primary btn-sm"
              type="button"
              onClick={handleSetupPayment}
            />
          </div>
        )}

        <PanelsWrapper>
          <Panel>
            <PanelHeader
              headerTitleComponent={
                <div className="tenant-lease-summary__panel-title">
                  <h4>Active Lease</h4>
                  {activeLease && (
                    <Link
                      href={`/tenants/${cuid}/${uid}/lease/${activeLease.luid}`}
                      className="tenant-lease-summary__panel-link"
                    >
                      View details <i className="bx bx-right-arrow-alt" />
                    </Link>
                  )}
                </div>
              }
            />
            <PanelContent>
              {activeLease ? (
                <div className="tenant-lease-summary">
                  {/* Hero rent block */}
                  <div className="tenant-lease-summary__hero">
                    <div className="tenant-lease-summary__hero-left">
                      <span className="tenant-lease-summary__rent-label">Monthly Rent</span>
                      <span className="tenant-lease-summary__rent-amount">
                        {formatCurrency(activeLease.monthlyRent, activeLease.currency)}
                      </span>
                    </div>
                    <div className="tenant-lease-summary__hero-right">
                      <div className="tenant-lease-summary__id">
                        <span className="tenant-lease-summary__number">
                          {activeLease.leaseNumber}
                        </span>
                        {badge && (
                          <StatusBadge status={badge.status}>
                            {badge.label}
                          </StatusBadge>
                        )}
                      </div>
                      {activeLease.propertyName && (
                        <p className="tenant-lease-summary__property-name muted">
                          {activeLease.propertyName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Info grid */}
                  <div className="tenant-lease-summary__grid">
                    <div className="tenant-lease-summary__field tenant-lease-summary__field--full">
                      <span className="tenant-lease-summary__field-label">
                        <i className="bx bx-map-pin" /> Property
                      </span>
                      <span className="tenant-lease-summary__field-value">
                        {activeLease.propertyAddress || "—"}
                      </span>
                    </div>

                    {activeLease.unitNumber && (
                      <div className="tenant-lease-summary__field">
                        <span className="tenant-lease-summary__field-label">
                          <i className="bx bx-door-open" /> Unit
                        </span>
                        <span className="tenant-lease-summary__field-value">
                          {activeLease.unitNumber}
                        </span>
                      </div>
                    )}

                    <div className="tenant-lease-summary__field">
                      <span className="tenant-lease-summary__field-label">
                        <i className="bx bx-calendar-check" /> Lease Start
                      </span>
                      <span className="tenant-lease-summary__field-value">
                        {activeLease.startDate
                          ? formatDate(activeLease.startDate, { displayFormat: "shortMonth" })
                          : "—"}
                      </span>
                    </div>

                    <div className="tenant-lease-summary__field">
                      <span className="tenant-lease-summary__field-label">
                        <i className="bx bx-calendar-x" /> Lease End
                      </span>
                      <span className="tenant-lease-summary__field-value">
                        {activeLease.endDate
                          ? formatDate(activeLease.endDate, { displayFormat: "shortMonth" })
                          : "Month-to-month"}
                      </span>
                    </div>

                    {activeLease.isExpiringSoon && (
                      <div className="tenant-lease-summary__field tenant-lease-summary__field--full">
                        <span className="tenant-lease-summary__expiry-warning">
                          <i className="bx bx-error" />
                          Lease expires in {activeLease.daysUntilExpiry} days — contact your property manager
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="detail-empty-state">
                  <i className="bx bx-file-blank" />
                  <h3>No Active Lease</h3>
                  <p>You do not have an active lease at this time.</p>
                </div>
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>
    </div>
  );
}
