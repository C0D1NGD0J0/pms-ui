import Link from "next/link";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { ICurrentUser } from "@interfaces/auth.interface";
import { AnalyticCard, CardGrid, Card } from "@components/Cards";
import { HorizontalBarChart, DonutChart } from "@components/Charts";
import { PanelContent, PanelHeader, Panel } from "@components/Panel";
import { InsightCardData } from "@app/(protectedRoutes)/dashboard/interfaces";

interface ChartDataPoint {
  name: string;
  value: number;
}

export interface DashboardViewProps {
  user: ICurrentUser | null | undefined;
  greeting: string;
  formattedDate: string;
  insightCardsData: InsightCardData[];
  serviceRequestColumns: TableColumn<object>[];
  serviceRequests: object[];
  paymentColumns: TableColumn<object>[];
  payments: object[];
  occupancyColumns: TableColumn<object>[];
  occupancyData: object[];
  priorityData: ChartDataPoint[];
  serviceTypeData: ChartDataPoint[];
  leaseStatusColumns: TableColumn<object>[];
  leaseStatuses: object[];
}

export function DashboardView({
  user,
  greeting,
  formattedDate,
  insightCardsData,
  serviceRequestColumns,
  serviceRequests,
  paymentColumns,
  payments,
  occupancyColumns,
  occupancyData,
  priorityData,
  serviceTypeData,
  leaseStatusColumns,
  leaseStatuses,
}: DashboardViewProps) {
  return (
    <div className="page admin-dashboard">
      <PageHeader
        title={`${greeting}, ${user?.displayName?.split(" ")[0] || "there"}!`}
        subtitle={formattedDate}
        headerBtn={
          <Link className="btn btn-primary" href={"/properties/new"}>
            <i className="bx bx-plus-circle"></i>
            Add Property
          </Link>
        }
      />

      <CardGrid className="dashboard-insights">
        {insightCardsData.map((card) => (
          <Card
            key={card.id}
            label={card.label}
            value={card.value}
            icon={card.icon}
            trend={card.trend}
            description={card.description}
          />
        ))}
      </CardGrid>

      <div className="dashboard-grid">
        <div className="dashboard-section dashboard-section--dual">
          <Panel className="dashboard-panel">
            <Table
              withHeader
              headerTitle="Recent Service Requests"
              columns={serviceRequestColumns}
              dataSource={serviceRequests}
              pagination={{ pageSize: 5 }}
              rowKey="id"
            />
          </Panel>
          <Panel className="dashboard-panel">
            <Table
              withHeader
              headerTitle="Upcoming Payments"
              columns={paymentColumns}
              dataSource={payments}
              pagination={{ pageSize: 5 }}
              rowKey="id"
            />
          </Panel>
        </div>

        <div className="dashboard-section dashboard-section--full">
          <Panel className="dashboard-panel">
            <Table
              withHeader
              headerTitle="Occupancy Overview"
              columns={occupancyColumns}
              dataSource={occupancyData}
              pagination={{ pageSize: 5 }}
              rowKey="id"
            />
          </Panel>
        </div>

        <div className="dashboard-section dashboard-section--dual">
          <Panel className="dashboard-panel">
            <PanelHeader header={{ title: "Priority Distribution" }} />
            <PanelContent>
              <AnalyticCard
                title="By Priority"
                data={priorityData}
                nameKey={"name"}
                valueKey={"value"}
                showLegend
              >
                <DonutChart data={priorityData} className="priority-chart" />
              </AnalyticCard>
            </PanelContent>
          </Panel>

          <Panel className="dashboard-panel">
            <PanelHeader header={{ title: "Service Requests by Type" }} />
            <PanelContent>
              <AnalyticCard title="By Service Type" data={serviceTypeData}>
                <HorizontalBarChart
                  data={serviceTypeData}
                  className="horizontal-bar-chart"
                />
              </AnalyticCard>
            </PanelContent>
          </Panel>
        </div>

        <div className="dashboard-section dashboard-section--full">
          <Panel className="dashboard-panel">
            <Table
              headerTitle="Active Leases"
              columns={leaseStatusColumns}
              dataSource={leaseStatuses}
              pagination={{ pageSize: 6 }}
              rowKey="id"
              withHeader
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
