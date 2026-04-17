import Link from "next/link";
import { Skeleton } from "@components/Skeleton";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { ICurrentUser } from "@interfaces/auth.interface";
import { AnalyticCard, CardGrid, Card } from "@components/Cards";
import { HorizontalBarChart, DonutChart } from "@components/Charts";
import { PanelContent, PanelHeader, Panel } from "@components/Panel";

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
}

export interface DashboardViewProps {
  user: ICurrentUser | null | undefined;
  greeting: string;
  formattedDate: string;
  isLoading: boolean;
  isError: boolean;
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
            <Link className="btn btn-primary" href={`/properties/${user.client.cuid}/new`}>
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
        <Skeleton type="card" active={isLoading} loading={isLoading} paragraph={{ rows: 1 }}>
          <CardGrid className="dashboard-insights">
            {keyMetricCards.map((card) => (
              <Card
                key={card.id}
                label={card.label}
                value={card.value}
                icon={card.icon}
                subText={card.subText}
                description={<ViewAllLink href={card.href} />}
              />
            ))}
          </CardGrid>
        </Skeleton>
      </section>

      {/* ── Row 2: Lease health ────────────────────────────────────────── */}
      <section className="dashboard-section">
        <Skeleton type="card" active={isLoading} loading={isLoading} paragraph={{ rows: 1 }}>
          <CardGrid className="dashboard-insights dashboard-insights--3col">
            {leaseHealthCards.map((card) => (
              <Card
                key={card.id}
                label={card.label}
                value={card.value}
                icon={card.icon}
                subText={card.subText}
                description={<ViewAllLink href={card.href} />}
              />
            ))}
          </CardGrid>
        </Skeleton>
      </section>

      {/* ── Row 3: Charts ─────────────────────────────────────────────── */}
      <div className="dashboard-section dashboard-section--dual">
        <Panel className="dashboard-panel">
          <PanelHeader header={{ title: "Maintenance by Priority" }} />
          <PanelContent>
            <Skeleton type="default" active={isLoading} loading={isLoading}>
              {priorityData.length > 0 ? (
                <AnalyticCard
                  title="By Priority"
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
                <AnalyticCard title="By Category" data={categoryData}>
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
