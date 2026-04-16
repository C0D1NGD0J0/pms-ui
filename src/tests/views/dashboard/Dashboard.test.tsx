"use client";

import React from "react";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { render, screen } from "@tests/utils/test-utils";
import Dashboard from "@app/(protectedRoutes)/dashboard/page";

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock("@hooks/useCurrentUser");
const mockUseCurrentUser = useCurrentUser as jest.MockedFunction<typeof useCurrentUser>;

jest.mock("@src/test-data/data", () => ({
  serviceRequestColumns: [
    { title: "Type", dataIndex: "type" },
    { title: "Property", dataIndex: "property" },
    { title: "Priority", dataIndex: "priority", isStatus: true },
    { title: "Status", dataIndex: "status", isStatus: true },
  ],
  leaseStatusColumns: [
    { title: "Property", dataIndex: "property" },
    { title: "Tenant", dataIndex: "tenant" },
    { title: "Renewal Status", dataIndex: "status", isStatus: true },
  ],
  insightCardsData: [
    { id: 1, label: "Properties", value: "24", icon: "bx-building", trend: { value: 12, isPositive: true }, description: "Active properties" },
    { id: 2, label: "Tenants", value: "156", icon: "bx-user", trend: { value: 8, isPositive: true }, description: "Active tenants" },
  ],
  occupancyColumns: [
    { title: "Property", dataIndex: "property" },
    { title: "Occupancy Rate", dataIndex: "occupancyRate" },
  ],
  serviceRequests: [
    { id: 1, type: "plumbing", property: "123 Main St", priority: "high", status: "open" },
    { id: 2, type: "hvac", property: "55 Oak Ave", priority: "urgent", status: "in_progress" },
  ],
  serviceTypeData: [
    { name: "Plumbing", value: 15 },
    { name: "Electrical", value: 10 },
  ],
  paymentColumns: [
    { title: "Tenant", dataIndex: "tenant" },
    { title: "Amount Due", dataIndex: "amountDue" },
  ],
  leaseStatuses: [
    { id: 1, tenant: "John Doe", property: "Building A", status: "active" },
    { id: 2, tenant: "Jane Smith", property: "Building B", status: "pending" },
  ],
  occupancyData: [
    { id: 1, property: "Building A", occupancyRate: "95%" },
    { id: 2, property: "Building B", occupancyRate: "87%" },
  ],
  priorityData: [
    { name: "High", value: 5 },
    { name: "Medium", value: 12 },
    { name: "Low", value: 8 },
  ],
  payments: [
    { id: 1, tenant: "John Doe", amountDue: "$1,500" },
    { id: 2, tenant: "Jane Smith", amountDue: "$2,000" },
  ],
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderDashboard() {
  return render(<Dashboard />, { withNotifications: false, withEvents: false });
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("Dashboard Page", () => {
  beforeEach(() => {
    mockUseCurrentUser.mockReturnValue({
      user: {
        uid: "user-123",
        displayName: "John Doe",
        email: "john@example.com",
        role: "admin",
      },
      isLoading: false,
      error: null,
    } as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ── Rendering ──────────────────────────────────────────────────────────────

  describe("Rendering", () => {
    it("renders the admin-dashboard page container", () => {
      const { container } = renderDashboard();
      expect(container.querySelector(".page.admin-dashboard")).toBeInTheDocument();
    });

    it("shows a time-based greeting with the user's first name", () => {
      renderDashboard();
      expect(screen.getByText(/John!/i)).toBeInTheDocument();
    });

    it("shows current date as the subtitle", () => {
      renderDashboard();
      const currentYear = new Date().getFullYear();
      const dateEl = screen.getByText(new RegExp(String(currentYear)));
      expect(dateEl).toBeInTheDocument();
    });

    it("renders 'Add Property' link to /properties/new", () => {
      renderDashboard();
      const link = screen.getByRole("link", { name: /add property/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/properties/new");
    });
  });

  // ── Insight Cards ──────────────────────────────────────────────────────────

  describe("Insight Cards", () => {
    it("renders all insight card labels", () => {
      renderDashboard();
      expect(screen.getByText("Properties")).toBeInTheDocument();
      expect(screen.getByText("Tenants")).toBeInTheDocument();
    });

    it("renders insight card values", () => {
      renderDashboard();
      expect(screen.getByText("24")).toBeInTheDocument();
      expect(screen.getByText("156")).toBeInTheDocument();
    });

    it("renders insight card descriptions", () => {
      renderDashboard();
      expect(screen.getByText("Active properties")).toBeInTheDocument();
      expect(screen.getByText("Active tenants")).toBeInTheDocument();
    });
  });

  // ── Data Tables ────────────────────────────────────────────────────────────

  describe("Data Tables", () => {
    it("renders Recent Service Requests table", () => {
      renderDashboard();
      expect(screen.getByText("Recent Service Requests")).toBeInTheDocument();
    });

    it("renders Upcoming Payments table", () => {
      renderDashboard();
      expect(screen.getByText("Upcoming Payments")).toBeInTheDocument();
    });

    it("renders Active Leases table", () => {
      renderDashboard();
      expect(screen.getByText("Active Leases")).toBeInTheDocument();
    });

    it("renders Occupancy Overview table", () => {
      renderDashboard();
      expect(screen.getByText("Occupancy Overview")).toBeInTheDocument();
    });
  });

  // ── Charts ─────────────────────────────────────────────────────────────────

  describe("Charts and Analytics", () => {
    it("renders Priority Distribution panel", () => {
      renderDashboard();
      expect(screen.getByText("Priority Distribution")).toBeInTheDocument();
    });

    it("renders By Priority chart label", () => {
      renderDashboard();
      expect(screen.getByText("By Priority")).toBeInTheDocument();
    });

    it("renders Service Requests by Type panel", () => {
      renderDashboard();
      expect(screen.getByText("Service Requests by Type")).toBeInTheDocument();
    });
  });

  // ── User Context ───────────────────────────────────────────────────────────

  describe("User Context", () => {
    it("greets a different user by first name", () => {
      mockUseCurrentUser.mockReturnValue({
        user: { uid: "user-456", displayName: "Jane Smith", email: "jane@example.com", role: "manager" },
        isLoading: false,
        error: null,
      } as any);

      renderDashboard();
      expect(screen.getByText(/Jane!/i)).toBeInTheDocument();
    });

    it("falls back to 'there' when displayName is absent", () => {
      mockUseCurrentUser.mockReturnValue({
        user: { uid: "user-789", email: "user@example.com", role: "staff" },
        isLoading: false,
        error: null,
      } as any);

      renderDashboard();
      expect(screen.getByText(/there!/i)).toBeInTheDocument();
    });

    it("renders dashboard structure even when user is null", () => {
      mockUseCurrentUser.mockReturnValue({ user: null, isLoading: false, error: null } as any);
      const { container } = renderDashboard();
      expect(container.querySelector(".page.admin-dashboard")).toBeInTheDocument();
    });
  });

  // ── Layout ─────────────────────────────────────────────────────────────────

  describe("Layout and Structure", () => {
    it("renders the dashboard-insights grid", () => {
      const { container } = renderDashboard();
      expect(container.querySelector(".dashboard-insights")).toBeInTheDocument();
    });

    it("renders the dashboard-grid container", () => {
      const { container } = renderDashboard();
      expect(container.querySelector(".dashboard-grid")).toBeInTheDocument();
    });
  });

  // ── Data Display ───────────────────────────────────────────────────────────

  describe("Data Display", () => {
    it("displays tenant names from lease data", () => {
      renderDashboard();
      const johnEls = screen.getAllByText("John Doe");
      expect(johnEls.length).toBeGreaterThan(0);
    });

    it("displays occupancy property names", () => {
      renderDashboard();
      expect(screen.getAllByText("Building A").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Building B").length).toBeGreaterThan(0);
    });

    it("displays payment amounts", () => {
      renderDashboard();
      expect(screen.getByText("$1,500")).toBeInTheDocument();
      expect(screen.getByText("$2,000")).toBeInTheDocument();
    });
  });
});
