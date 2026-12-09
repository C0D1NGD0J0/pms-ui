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
  describe("Active Lease Panel", () => {
    it("should render the Active Lease panel when tenant has an active lease", () => {
      render(<OverviewTab tenant={mockTenantWithLease as any} />);

      expect(screen.getByText("Active Lease")).toBeInTheDocument();
      expect(screen.getByText("LSE-001")).toBeInTheDocument();
    });

    it("should NOT render the Active Lease panel when tenant has no active lease", () => {
      render(<OverviewTab tenant={mockTenantNoLease as any} />);

      expect(screen.queryByText("Active Lease")).not.toBeInTheDocument();
    });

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
