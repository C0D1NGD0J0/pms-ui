import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@tests/utils/test-utils";
import { OverviewTab } from "@app/(protectedRoutes)/users/[cuid]/vendors/components/tabs/OverviewTab";

const mockVendor = {
  profile: {
    fullName: "Bob Plumber",
    firstName: "Bob",
    lastName: "Plumber",
    email: "bob@plumbing.com",
    phoneNumber: "555-0300",
    about: "",
    contact: { phone: "555-0300", email: "bob@plumbing.com" },
    uid: "vendor-123",
    displayName: "Bob Plumber",
    roles: ["vendor"],
    isActive: true,
    userType: "vendor" as const,
    avatar: { url: "" },
  },
  status: "active",
  userType: "vendor" as const,
  vendorInfo: {
    companyName: "Bob's Plumbing Co.",
    businessType: "Plumbing",
    registrationNumber: "REG-001",
    yearsInBusiness: 8,
    taxId: "",
    isLinkedAccount: false,
    linkedVendorUid: null,
    isPrimaryVendor: true,
    tags: ["certified", "insured"],
    stats: {
      completedJobs: 85,
      activeJobs: 3,
      rating: "4.7",
      onTimeRate: "92%",
      responseTime: "2h",
    },
    servicesOffered: { plumbing: true, hvac: false },
    contactPerson: { name: "", jobTitle: "", email: "", phone: "" },
    serviceAreas: { baseLocation: "", maxDistance: 25 },
    insuranceInfo: {
      provider: "",
      policyNumber: "",
      expirationDate: null,
      coverageAmount: 0,
    },
  },
};

const mockVendorMinimal = {
  profile: {
    fullName: "Jane Contractor",
    firstName: "Jane",
    lastName: "Contractor",
    email: "jane@contractor.com",
    phoneNumber: "",
    about: "",
    contact: { phone: "", email: "jane@contractor.com" },
    uid: "vendor-456",
    displayName: "Jane Contractor",
    roles: ["vendor"],
    isActive: true,
    userType: "vendor" as const,
    avatar: { url: "" },
  },
  status: "active",
  userType: "vendor" as const,
  vendorInfo: null,
};

describe("Vendor OverviewTab", () => {
  describe("Performance Panel", () => {
    it("should format rating out of 5", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("4.7 / 5")).toBeInTheDocument();
    });

    it("should not render Performance panel when stats are null", () => {
      const vendorNoStats = {
        ...mockVendor,
        vendorInfo: {
          ...mockVendor.vendorInfo,
          stats: null,
          servicesOffered: {},
        },
      };
      render(<OverviewTab vendor={vendorNoStats as any} />);

      expect(screen.queryByText("Performance")).not.toBeInTheDocument();
    });
  });

  describe("Services Offered Panel", () => {
    it("should not display disabled services", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("Services Offered")).toBeInTheDocument();
      expect(screen.queryAllByText("Hvac").length).toBe(0);
    });

    it("should not render Services Offered panel when all services are disabled", () => {
      const vendorNoServices = {
        ...mockVendor,
        vendorInfo: {
          ...mockVendor.vendorInfo,
          stats: null,
          servicesOffered: { plumbing: false, hvac: false },
        },
      };
      render(<OverviewTab vendor={vendorNoServices as any} />);

      expect(screen.queryByText("Services Offered")).not.toBeInTheDocument();
    });

    it("should format camelCase service keys to human-readable labels", () => {
      const vendorMultiServices = {
        ...mockVendor,
        vendorInfo: {
          ...mockVendor.vendorInfo,
          stats: null,
          servicesOffered: { generalMaintenance: true },
        },
      };
      render(<OverviewTab vendor={vendorMultiServices as any} />);

      // ListItem with variant="info" appends ":" to the title label
      expect(screen.getByText(/General Maintenance/)).toBeInTheDocument();
    });
  });

  describe("Missing vendorInfo", () => {
    it("should hide third row and show N/A fallbacks when vendorInfo is null", () => {
      render(<OverviewTab vendor={mockVendorMinimal as any} />);

      expect(screen.queryByText("Performance")).not.toBeInTheDocument();
      expect(screen.queryByText("Services Offered")).not.toBeInTheDocument();
      expect(screen.getAllByText("N/A").length).toBeGreaterThan(0);
    });
  });
});
