"use client";

import React from "react";
import { render, screen } from "@tests/utils/test-utils";
import { DashboardView } from "@app/(protectedRoutes)/dashboard/[cuid]/view";
import type { DashboardViewProps } from "@app/(protectedRoutes)/dashboard/[cuid]/view";

// ── Helpers ───────────────────────────────────────────────────────────────────

const TEST_CUID = "test-cuid-123";

function makeBaseProps(
  overrides: Partial<DashboardViewProps> = {}
): DashboardViewProps {
  return {
    user: {
      uid: "user-123",
      displayName: "John Doe",
      email: "john@example.com",
      role: "admin",
      client: { cuid: TEST_CUID },
    } as unknown as DashboardViewProps["user"],
    greeting: "Good morning",
    formattedDate: "Monday, January 1, 2025",
    isLoading: false,
    isError: false,
    isSuperAdmin: false,
    isStaff: false,
    department: "",
    stats: undefined,
    subscription: null,
    paymentFlow: null,
    paymentProcessor: null,
    keyMetricCards: [
      {
        id: "properties",
        label: "Properties",
        value: 3,
        icon: <i />,
        subText: "2 occupied · 1 vacant",
        href: `/properties/${TEST_CUID}`,
        color: "primary",
      },
      {
        id: "tenants",
        label: "Tenants",
        value: 5,
        icon: <i />,
        subText: "5 active tenants",
        href: `/users/${TEST_CUID}/tenants`,
        color: "info",
      },
      {
        id: "staff",
        label: "Staff Members",
        value: 2,
        icon: <i />,
        subText: "Employees & managers",
        href: `/users/${TEST_CUID}/staff`,
        color: "success",
      },
      {
        id: "service-requests",
        label: "Service Requests",
        value: 4,
        icon: <i />,
        subText: "1 in progress",
        href: `/service_requests/${TEST_CUID}`,
        color: "warning",
      },
      {
        id: "monthly-revenue",
        label: "Monthly Revenue",
        value: "$12,000",
        icon: <i />,
        subText: "0 overdue",
        href: `/payments/${TEST_CUID}`,
        color: "revenue",
      },
    ],
    leaseHealthCards: [
      {
        id: "active-leases",
        label: "Active Leases",
        value: 4,
        icon: <i />,
        subText: "1 expiring in 30 days",
        href: `/leases/${TEST_CUID}`,
        color: "info",
      },
      {
        id: "occupancy-rate",
        label: "Occupancy Rate",
        value: "80.0%",
        icon: <i />,
        subText: "78.5% lease occupancy",
        href: `/properties/${TEST_CUID}`,
        color: "primary",
      },
      {
        id: "pending-payments",
        label: "Pending Payments",
        value: "$2,500",
        icon: <i />,
        subText: "On-time rate: 92.0%",
        href: `/payments/${TEST_CUID}`,
        color: "danger",
      },
    ],
    cuid: TEST_CUID,
    recentMRs: [],
    recentMRsLoading: false,
    hasGuestPassFeature: false,
    gpStats: null,
    expiringLeases: [],
    expiringLeasesLoading: false,
    upcomingInspections: [],
    upcomingInspectionsLoading: false,
    pendingVacateRequests: [],
    pendingVacateLoading: false,
    pendingRenewalRequests: [],
    pendingRenewalLoading: false,
    activeOffboardings: [],
    activeOffboardingsLoading: false,
    ...overrides,
  };
}

function renderDashboard(overrides: Partial<DashboardViewProps> = {}) {
  return render(<DashboardView {...makeBaseProps(overrides)} />, {
    withNotifications: false,
    withEvents: false,
  });
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("Dashboard Page", () => {
  // ── Rendering ──────────────────────────────────────────────────────────────

  describe("Rendering", () => {
    it("renders the admin-dashboard page container", () => {
      const { container } = renderDashboard();
      expect(
        container.querySelector(".page.admin-dashboard")
      ).toBeInTheDocument();
    });

    it("shows greeting and user's first name", () => {
      renderDashboard();
      expect(screen.getByText(/Good morning, John!/i)).toBeInTheDocument();
    });

    it("shows formatted date as subtitle", () => {
      renderDashboard();
      expect(screen.getByText("Monday, January 1, 2025")).toBeInTheDocument();
    });

    it("renders Add Property link with cuid in path", () => {
      renderDashboard();
      const link = screen.getByRole("link", { name: /add property/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", `/properties/${TEST_CUID}/new`);
    });

    it("does not show Add Property link when user has no cuid", () => {
      renderDashboard({
        user: {
          uid: "x",
          displayName: "No Cuid",
        } as DashboardViewProps["user"],
      });
      expect(
        screen.queryByRole("link", { name: /add property/i })
      ).not.toBeInTheDocument();
    });
  });

  // ── Metric Cards ───────────────────────────────────────────────────────────

  describe("Metric Cards", () => {
    it("renders all key metric card labels", () => {
      renderDashboard();
      expect(screen.getByText("Properties")).toBeInTheDocument();
      expect(screen.getByText("Tenants")).toBeInTheDocument();
      expect(screen.getByText("Staff Members")).toBeInTheDocument();
      expect(screen.getByText("Service Requests")).toBeInTheDocument();
      expect(screen.getByText("Monthly Revenue")).toBeInTheDocument();
    });

    it("renders all lease health card labels", () => {
      renderDashboard();
      expect(screen.getByText("Active Leases")).toBeInTheDocument();
      expect(screen.getByText("Occupancy Rate")).toBeInTheDocument();
      expect(screen.getByText("Pending Payments")).toBeInTheDocument();
    });

    it("renders card values", () => {
      renderDashboard();
      expect(screen.getByText("3")).toBeInTheDocument(); // Properties
      expect(screen.getByText("$12,000")).toBeInTheDocument(); // Monthly Revenue
      expect(screen.getByText("$2,500")).toBeInTheDocument(); // Pending Payments
    });
  });

  // ── Activity Tables ────────────────────────────────────────────────────────

  describe("Activity Tables", () => {
    it("renders Recent Service Requests panel", () => {
      renderDashboard();
      expect(screen.getByText("Recent Service Requests")).toBeInTheDocument();
    });

    it("shows empty state when no recent MRs", () => {
      renderDashboard({ recentMRs: [], recentMRsLoading: false });
      expect(screen.getByText(/No service requests yet/i)).toBeInTheDocument();
    });

    it("renders Upcoming Inspections panel", () => {
      renderDashboard();
      expect(screen.getByText("Upcoming Inspections")).toBeInTheDocument();
    });

    it("shows empty state when no upcoming inspections", () => {
      renderDashboard({
        upcomingInspections: [],
        upcomingInspectionsLoading: false,
      });
      expect(
        screen.getByText(/No upcoming inspections scheduled/i)
      ).toBeInTheDocument();
    });
  });

  // ── Error State ────────────────────────────────────────────────────────────

  describe("Error State", () => {
    it("shows error message when isError is true", () => {
      renderDashboard({ isError: true });
      expect(screen.getByText("Could not load dashboard")).toBeInTheDocument();
    });
  });

  // ── User Context ───────────────────────────────────────────────────────────

  describe("User Context", () => {
    it("greets a different user by first name", () => {
      renderDashboard({
        user: {
          uid: "u2",
          displayName: "Jane Smith",
          client: { cuid: TEST_CUID },
        } as DashboardViewProps["user"],
        greeting: "Good afternoon",
      });
      expect(screen.getByText(/Good afternoon, Jane!/i)).toBeInTheDocument();
    });

    it("falls back to 'there' when displayName is absent", () => {
      renderDashboard({
        user: { uid: "u3", email: "x@x.com" } as DashboardViewProps["user"],
        greeting: "Good evening",
      });
      expect(screen.getByText(/Good evening, there!/i)).toBeInTheDocument();
    });
  });

  // ── Super Admin Section ────────────────────────────────────────────────────

  describe("Super Admin Cards", () => {
    it("does not render super-admin section for regular admin", () => {
      renderDashboard({ isSuperAdmin: false });
      expect(screen.queryByText("Subscription Plan")).not.toBeInTheDocument();
      expect(screen.queryByText("Payout Account")).not.toBeInTheDocument();
    });

    it("renders super-admin section when isSuperAdmin is true", () => {
      renderDashboard({ isSuperAdmin: true });
      expect(screen.getByText("Subscription Plan")).toBeInTheDocument();
      expect(screen.getByText("Payout Account")).toBeInTheDocument();
      expect(screen.getByText("Billing Status")).toBeInTheDocument();
    });
  });
});
