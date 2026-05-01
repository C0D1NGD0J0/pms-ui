import Link from "next/link";
import { Skeleton } from "@components/Skeleton";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { AnalyticCard, CardGrid, Card } from "@components/Cards";
import { HorizontalBarChart, DonutChart } from "@components/Charts";
import { PanelContent, PanelHeader, Panel } from "@components/Panel";
import { IUserSubscription, ICurrentUser } from "@interfaces/auth.interface";

interface ChartDataPoint {
  name: string;
  value: number;
}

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

export interface DashboardViewProps {
  user: ICurrentUser | null | undefined;
  greeting: string;
  formattedDate: string;
  isLoading: boolean;
  isError: boolean;
  isSuperAdmin: boolean;
  subscription: IUserSubscription | null;
  paymentProcessor: ICurrentUser["paymentProcessor"] | null;
  keyMetricCards: DashboardCard[];
  leaseHealthCards: DashboardCard[];
  priorityData: ChartDataPoint[];
  categoryData: ChartDataPoint[];
}

function ViewAllLink({ href }: { href: string }) {
  return (
    <Link href={href} className="dashboard-card__view-all">
      View all <i className="bx bx-right-arrow-alt" />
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
  subscription,
  paymentProcessor,
  keyMetricCards,
  leaseHealthCards,
  priorityData,
  categoryData,
}: DashboardViewProps) {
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
              <i className="bx bx-plus-circle" />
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
              icon={<i className="bx bx-badge-check" />}
              subText={
                subscription
                  ? `${subscription.plan.status} · ${subscription.plan.billingInterval}`
                  : "No active plan"
              }
              color={
                subscription?.plan.status === "active"
                  ? "success"
                  : subscription?.plan.status === "past_due"
                    ? "danger"
                    : "warning"
              }
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/client/${user.client.cuid}/account_settings`}
                    className="dashboard-card__view-all"
                  >
                    Manage <i className="bx bx-right-arrow-alt" />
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
              icon={<i className="bx bx-transfer" />}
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
                    View payouts <i className="bx bx-right-arrow-alt" />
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
              icon={<i className="bx bx-credit-card" />}
              subText={
                subscription?.paymentFlow?.daysUntilDowngrade != null
                  ? `${subscription.paymentFlow.daysUntilDowngrade}d until downgrade`
                  : subscription?.paymentFlow?.requiresPayment
                    ? (subscription.paymentFlow.reason ?? "Payment needed")
                    : "No issues"
              }
              color={
                subscription?.paymentFlow?.requiresPayment
                  ? "danger"
                  : "success"
              }
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/client/${user.client.cuid}/account_settings`}
                    className="dashboard-card__view-all"
                  >
                    Billing <i className="bx bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
          </CardGrid>
        </section>
      )}

      {/* ── Row 4: Charts ─────────────────────────────────────────────── */}
      <div className="dashboard-section dashboard-section--dual">
        <Panel className="dashboard-panel">
          <PanelHeader header={{ title: "Maintenance by Priority" }} />
          <PanelContent>
            <Skeleton type="default" active={isLoading} loading={isLoading}>
              {priorityData.length > 0 ? (
                <AnalyticCard
                  data={priorityData}
                  nameKey="name"
                  valueKey="value"
                  showLegend
                >
                  <DonutChart data={priorityData} className="priority-chart" />
                </AnalyticCard>
              ) : (
                !isLoading && (
                  <EmptyState
                    type="info"
                    title="No data"
                    description="No maintenance requests recorded yet."
                  />
                )
              )}
            </Skeleton>
          </PanelContent>
        </Panel>

        <Panel className="dashboard-panel">
          <PanelHeader header={{ title: "Maintenance by Category" }} />
          <PanelContent>
            <Skeleton type="default" active={isLoading} loading={isLoading}>
              {categoryData.length > 0 ? (
                <AnalyticCard data={categoryData}>
                  <HorizontalBarChart
                    data={categoryData}
                    className="horizontal-bar-chart"
                  />
                </AnalyticCard>
              ) : (
                !isLoading && (
                  <EmptyState
                    type="info"
                    title="No data"
                    description="No maintenance requests recorded yet."
                  />
                )
              )}
            </Skeleton>
          </PanelContent>
        </Panel>
      </div>
    </div>
  );
}
