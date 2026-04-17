import { Loading } from "@components/Loading";
import { CardGrid, Card } from "@components/Cards";
import { formatCurrency } from "@utils/currencyMapper";
import { ListItem } from "@components/ListItem/ListItem";
import { PageHeader } from "@components/PageElements/Header";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface LeaseInfoItem {
  icon: string;
  label: string;
  value: string;
}

interface TenantDashboardViewProps {
  isLoading: boolean;
  firstName: string;
  activeLease: Record<string, unknown> | undefined;
  metrics:
    | {
        totalRentPaid?: number;
        onTimePaymentRate?: number;
        averagePaymentDelay?: number;
        totalMaintenanceRequests?: number;
      }
    | undefined;
  leaseInfoItems: LeaseInfoItem[];
}

export function TenantDashboardView({
  isLoading,
  firstName,
  activeLease,
  metrics,
  leaseInfoItems,
}: TenantDashboardViewProps) {
  if (isLoading) {
    return <Loading description="Loading your dashboard..." size="regular" />;
  }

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

        {activeLease ? (
          <PanelsWrapper>
            <Panel>
              <PanelHeader header={{ title: "Active Lease" }} />
              <PanelContent>
                <div className="info-list">
                  {leaseInfoItems.map((item) => (
                    <ListItem
                      key={item.label}
                      variant="info"
                      icon={item.icon}
                      title={item.label}
                      subtitle={item.value}
                    />
                  ))}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        ) : (
          <PanelsWrapper>
            <Panel>
              <PanelContent>
                <div className="detail-empty-state">
                  <i className="bx bx-file-blank"></i>
                  <h3>No Active Lease</h3>
                  <p>You do not have an active lease at this time.</p>
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        )}
      </div>
    </div>
  );
}
