import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@tests/utils/test-utils";
import { OverviewTab } from "@app/(protectedRoutes)/users/[cuid]/staff/components/tabs/OverviewTab";

const mockEmployee = {
  profile: {
    fullName: "John Doe",
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@example.com",
    phoneNumber: "555-0100",
    about: "",
    contact: { phone: "555-0100", email: "john.doe@example.com" },
    uid: "user-123",
    displayName: "John Doe",
    roles: ["staff"],
    isActive: true,
    userType: "employee" as const,
    avatar: { url: "" },
  },
  status: "active",
  properties: [],
  tasks: [],
  documents: [],
  employeeInfo: {
    employeeId: "EMP-001",
    hireDate: "2022-03-15",
    tenure: "3 years",
    employmentType: "full-time",
    department: "Operations",
    position: "Property Manager",
    directManager: "Jane Smith",
    skills: ["property management"],
    officeInfo: {
      address: "123 Main St",
      city: "Chicago",
      workHours: "9am-5pm",
    },
    emergencyContact: {
      name: "Mary Doe",
      relationship: "Spouse",
      phone: "555-0199",
    },
    stats: {
      propertiesManaged: 5,
      unitsManaged: 50,
      tasksCompleted: 120,
      onTimeRate: "95%",
      rating: "4.8",
      activeTasks: 3,
    },
    performance: {
      taskCompletionRate: 95,
      tenantSatisfaction: "4.8",
      avgOccupancyRate: 92,
      avgResponseTime: "2h",
    },
    tags: ["top-performer"],
  },
};

describe("Staff OverviewTab", () => {
  describe("Personal Information Panel", () => {
    it("should render the Personal Information panel header", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("Personal Information")).toBeInTheDocument();
    });

    it("should display employee full name", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("John Doe")).toBeInTheDocument();
    });

    it("should display employee email", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("john.doe@example.com")).toBeInTheDocument();
    });

    it("should display employee phone number", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("555-0100")).toBeInTheDocument();
    });
  });

  describe("Employment Details Panel", () => {
    it("should render the Employment Details panel header", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("Employment Details")).toBeInTheDocument();
    });

    it("should display employee position", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("Property Manager")).toBeInTheDocument();
    });

    it("should display employee department", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("Operations")).toBeInTheDocument();
    });

    it("should display employee ID", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("EMP-001")).toBeInTheDocument();
    });

    it("should display direct manager", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      expect(screen.getByText("Jane Smith")).toBeInTheDocument();
    });

    it("should format and display hire date", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      // Date should be formatted (exact output depends on locale, but year should appear)
      expect(screen.getByText(/2022/)).toBeInTheDocument();
    });
  });

  describe("Field Labels", () => {
    it("should render all expected field labels", () => {
      render(<OverviewTab employee={mockEmployee as any} />);

      // Some labels may appear in multiple DOM nodes (label span + parent containers)
      expect(screen.queryAllByText(/Full Name/).length).toBeGreaterThan(0);
      expect(screen.queryAllByText(/^Email/).length).toBeGreaterThan(0);
      expect(screen.queryAllByText(/^Phone/).length).toBeGreaterThan(0);
      expect(screen.queryAllByText(/Position/).length).toBeGreaterThan(0);
      expect(screen.queryAllByText(/Department/).length).toBeGreaterThan(0);
      expect(screen.queryAllByText(/Employee ID/).length).toBeGreaterThan(0);
      expect(screen.queryAllByText(/Hire Date/).length).toBeGreaterThan(0);
      expect(screen.queryAllByText(/Manager/).length).toBeGreaterThan(0);
    });
  });
});
