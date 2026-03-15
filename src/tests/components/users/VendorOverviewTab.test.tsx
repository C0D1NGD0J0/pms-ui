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
    yearsInBusiness: "8",
    rating: 4.7,
    reviewCount: 42,
    totalRevenue: "$120,000",
    totalProjects: 85,
    activeProjects: 3,
    isLinkedAccount: false,
    tags: ["certified", "insured"],
    stats: {
      onTimeRate: "92%",
      responseTime: "2h",
      repeatRate: "78%",
    },
    servicesOffered: { plumbing: true, hvac: false },
    contactPerson: null,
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
      expect(screen.getByText(/^Email/)).toBeInTheDocument();
      expect(screen.getByText(/^Phone/)).toBeInTheDocument();
      expect(screen.getByText(/Company/)).toBeInTheDocument();
      expect(screen.getByText(/Business Type/)).toBeInTheDocument();
      expect(screen.getByText(/Registration #/)).toBeInTheDocument();
      expect(screen.getByText(/Years in Business/)).toBeInTheDocument();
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
