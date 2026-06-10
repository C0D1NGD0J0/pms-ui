// Re-export all mock data through the central registry
export {
  ENABLE_MOCK,
  MOCK_DATA,
  type ServiceRequest,
  type DashboardPayment as Payment,
  type LeaseStatus,
  type OccupancyData,
  type MockVendorReview,
  type MockVendorProject,
  type MockVendorService,
} from "./mockData";

import { Icon } from "@components/Icon";

// Convenience shorthands kept for backwards compatibility
import { MOCK_DATA } from "./mockData";

export const priorityData = MOCK_DATA.dashboard.priorityData;
export const serviceTypeData = MOCK_DATA.dashboard.serviceTypeData;
export const statusFilterOptions = MOCK_DATA.dashboard.statusFilterOptions;
export const filterOptions = MOCK_DATA.dashboard.filterOptions;
export const insightCardsData = MOCK_DATA.dashboard.insightCards;
export const serviceRequests = MOCK_DATA.dashboard.serviceRequests;
export const payments = MOCK_DATA.dashboard.payments;
export const leaseStatuses = MOCK_DATA.dashboard.leaseStatuses;
export const occupancyData = MOCK_DATA.dashboard.occupancyData;

// ─── Column definitions (keep here — they contain JSX renderers) ──────────────

export const serviceRequestColumns = [
  { title: "Service Type", dataIndex: "type" },
  { title: "Property", dataIndex: "property" },
  { title: "Priority", dataIndex: "priority", isStatus: true },
  { title: "Status", dataIndex: "status", isStatus: true },
  {
    title: "Action",
    dataIndex: "id",
    render: () => (
      <div className="status primary">
        <Icon name="bx-glasses" />
      </div>
    ),
  },
];

export const paymentColumns = [
  { title: "Property", dataIndex: "property" },
  { title: "Tenant", dataIndex: "tenant" },
  { title: "Due Date", dataIndex: "dueDate" },
  {
    title: "Amount Due",
    dataIndex: "amount",
    render: (amount: number) => `${amount.toFixed(2)}`,
  },
  {
    title: "Action",
    dataIndex: "id",
    render: () => (
      <div className="status primary">
        <Icon name="bx-glasses" />
      </div>
    ),
  },
];

export const leaseStatusColumns = [
  { title: "Property", dataIndex: "property" },
  { title: "Tenant", dataIndex: "tenant" },
  { title: "Lease End Date", dataIndex: "endDate" },
  { title: "Days Remaining", dataIndex: "daysRemaining" },
  { title: "Renewal Status", dataIndex: "status", isStatus: true },
  {
    title: "Action",
    dataIndex: "id",
    render: () => (
      <div className="status primary">
        <Icon name="bx-glasses" />
        <Icon name="bx-envelope" />
      </div>
    ),
  },
];

export const occupancyColumns = [
  { title: "Property", dataIndex: "property" },
  { title: "Units", dataIndex: "maxAllowedUnits" },
  { title: "Occupied", dataIndex: "occupiedUnits" },
  {
    title: "Occupancy Rate",
    dataIndex: "occupancyRate",
    render: (rate: number) => (
      <div className="progress-bar">
        <div
          className={`progress ${rate < 85 ? "warning" : ""}`}
          style={{ width: `${rate}%` }}
        ></div>
        <span>{rate}%</span>
      </div>
    ),
  },
  {
    title: "Change",
    dataIndex: "change",
    render: (change: { direction: string; text: string }) => (
      <span
        className={
          change.direction === "up"
            ? "success"
            : change.direction === "down"
              ? "danger"
              : ""
        }
      >
        {change.text}
      </span>
    ),
  },
];
