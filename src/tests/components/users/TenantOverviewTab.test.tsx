import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@tests/utils/test-utils";
import { OverviewTab } from "@app/(protectedRoutes)/users/[cuid]/tenants/components/tabs/OverviewTab";

const mockTenantWithLease = {
  profile: {
    fullName: "Alice Johnson",
    email: "alice@example.com",
    phoneNumber: "555-0200",
  },
  joinedDate: "2023-01-15",
  tenantInfo: {
    activeLeases: [
      {
        leaseNumber: "LSE-001",
        luid: "lease-abc123",
      },
    ],
  },
  tenantMetrics: {
    currentRentStatus: "current",
    onTimePaymentRate: 95,
  },
};

const mockTenantNoLease = {
  profile: {
    fullName: "Bob Williams",
    email: "bob@example.com",
    phoneNumber: "555-0201",
  },
  joinedDate: "2024-06-01",
  tenantInfo: {
    activeLeases: [],
  },
  tenantMetrics: null,
};

describe("Tenant OverviewTab", () => {
  describe("Personal Information Panel", () => {
    it("should render the Personal Information panel header", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("Personal Information")).toBeInTheDocument();
    });

    it("should display tenant full name", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("Alice Johnson")).toBeInTheDocument();
    });

    it("should display tenant email", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    });

    it("should display tenant phone number", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("555-0200")).toBeInTheDocument();
    });

    it("should display joined date containing the year", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText(/2023/)).toBeInTheDocument();
    });
  });

  describe("Active Lease Panel", () => {
    it("should render the Active Lease panel when tenant has an active lease", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("Active Lease")).toBeInTheDocument();
    });

    it("should display lease number in active lease panel", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("LSE-001")).toBeInTheDocument();
    });

    it("should display rent status in active lease panel", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("current")).toBeInTheDocument();
    });

    it("should display on-time payment rate", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("95%")).toBeInTheDocument();
    });

    it("should NOT render the Active Lease panel when tenant has no active lease", () => {
      render(<OverviewTab tenant={mockTenantNoLease as any} />);

      expect(screen.queryByText("Active Lease")).not.toBeInTheDocument();
    });
  });

  describe("Field Labels", () => {
    it("should render all personal info field labels", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText(/Full Name/)).toBeInTheDocument();
      expect(screen.getByText(/^Email/)).toBeInTheDocument();
      expect(screen.getByText(/^Phone/)).toBeInTheDocument();
      expect(screen.getByText(/Tenant Since/)).toBeInTheDocument();
    });

    it("should render active lease field labels when lease exists", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText(/Lease Number/)).toBeInTheDocument();
      expect(screen.getByText(/Payment Status/)).toBeInTheDocument();
      expect(screen.getByText(/On-Time Rate/)).toBeInTheDocument();
    });
  });

  describe("Fallback to luid", () => {
    it("should display luid when leaseNumber is absent", () => {
      const tenantWithLuidOnly = {
        ...mockTenantWithLease,
        tenantInfo: {
          activeLeases: [{ luid: "lease-abc123" }],
        },
      };

      render(<OverviewTab tenant={tenantWithLuidOnly as any} />);

      expect(screen.getByText("lease-abc123")).toBeInTheDocument();
    });
  });
});
