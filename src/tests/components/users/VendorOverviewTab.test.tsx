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
  describe("Personal Information Panel", () => {
    it("should render the Personal Information panel header", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("Personal Information")).toBeInTheDocument();
    });

    it("should display vendor full name", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("Bob Plumber")).toBeInTheDocument();
    });

    it("should display vendor email", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("bob@plumbing.com")).toBeInTheDocument();
    });

    it("should display vendor phone number", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("555-0300")).toBeInTheDocument();
    });
  });

  describe("Business Details Panel", () => {
    it("should render the Business Details panel header", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("Business Details")).toBeInTheDocument();
    });

    it("should display company name", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("Bob's Plumbing Co.")).toBeInTheDocument();
    });

    it("should display business type", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("Plumbing")).toBeInTheDocument();
    });

    it("should display registration number", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("REG-001")).toBeInTheDocument();
    });

    it("should display years in business", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("8")).toBeInTheDocument();
    });
  });

  describe("Field Labels", () => {
    it("should render all expected field labels", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText(/Full Name/)).toBeInTheDocument();
      // Email label appears on multiple panels (Personal Info + Contact) — use getAllByText
      expect(screen.getAllByText(/Email/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Phone/).length).toBeGreaterThan(0);
      expect(screen.getByText(/Company/)).toBeInTheDocument();
      expect(screen.getByText(/Business Type/)).toBeInTheDocument();
      expect(screen.getByText(/Registration #/)).toBeInTheDocument();
      expect(screen.getByText(/Years in Business/)).toBeInTheDocument();
    });
  });

  describe("Performance Panel", () => {
    it("should render the Performance panel when stats are present", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("Performance")).toBeInTheDocument();
    });

    it("should display completed jobs count", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("85")).toBeInTheDocument();
    });

    it("should display active jobs count", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("3")).toBeInTheDocument();
    });

    it("should display rating", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("4.7 / 5")).toBeInTheDocument();
    });

    it("should display on-time rate", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("92%")).toBeInTheDocument();
    });

    it("should display response time", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("2h")).toBeInTheDocument();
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
    it("should render the Services Offered panel when enabled services exist", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      expect(screen.getByText("Services Offered")).toBeInTheDocument();
    });

    it("should display enabled services as formatted labels", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      // plumbing: true → "Plumbing"
      expect(screen.getAllByText("Plumbing").length).toBeGreaterThan(0);
    });

    it("should not display disabled services", () => {
      render(<OverviewTab vendor={mockVendor as any} />);

      // hvac: false → should not appear in Services Offered as a chip
      // There are no "Hvac" entries (camelCase → "Hvac", but it's filtered out)
      const hvacChips = screen.queryAllByText("Hvac");
      expect(hvacChips.length).toBe(0);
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

  describe("Third row visibility", () => {
    it("should not render third row when vendorInfo is null", () => {
      render(<OverviewTab vendor={mockVendorMinimal as any} />);

      expect(screen.queryByText("Performance")).not.toBeInTheDocument();
      expect(screen.queryByText("Services Offered")).not.toBeInTheDocument();
    });
  });

  describe("Fallback values", () => {
    it("should show N/A for missing vendor info fields", () => {
      render(<OverviewTab vendor={mockVendorMinimal as any} />);

      const naElements = screen.getAllByText("N/A");
      expect(naElements.length).toBeGreaterThan(0);
    });
  });
});
