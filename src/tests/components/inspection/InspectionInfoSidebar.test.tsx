import React from "react";
import { render, screen } from "@testing-library/react";
import { InspectionInfoSidebar } from "@components/Inspection/InspectionInfoSidebar";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

const baseMockInspection: IInspection = {
  _id: "1",
  iuid: "ins-001",
  cuid: "client-1",
  type: InspectionType.MOVE_OUT,
  status: InspectionStatus.SUBMITTED,
  scheduledDate: "2026-07-20T10:00:00Z",
  completedDate: "2026-07-20T14:00:00Z",
  overallCondition: ConditionRating.GOOD,
  rooms: [],
  media: [],
  createdBy: "staff-1",
  createdAt: "2026-07-10T08:00:00Z",
  updatedAt: "2026-07-20T14:00:00Z",
  leaseId: {
    _id: "lease-1",
    propertyUnitId: { _id: "u1", unitNumber: "2B" },
  },
  propertyId: {
    _id: "prop-1",
    pid: "prop-1",
    name: "Oakwood Apartments",
    address: { street: "123 Oak St" },
  },
  inspectorUid: "staff-uid-1",
  inspectorInfo: {
    firstName: "James",
    lastName: "Carter",
    email: "james@example.com",
  },
  tenantId: {
    _id: "tenant-1",
    uid: "tenant-uid-1",
    email: "john@example.com",
    profile: {
      personalInfo: { firstName: "John", lastName: "Smith" },
    },
  },
};

const mockTimelineItems = [
  {
    date: "2026-07-10T08:00:00Z",
    title: "Inspection Scheduled",
    desc: "Scheduled for 2026-07-20",
    completed: true,
  },
  {
    date: "2026-07-20T10:00:00Z",
    title: "Inspection Started",
    desc: "Inspector began the walkthrough",
    completed: true,
  },
  {
    date: "2026-07-20T14:00:00Z",
    title: "Report Submitted",
    desc: "Inspection report submitted for review",
    completed: true,
  },
  {
    date: "",
    title: "Report Approved",
    desc: "Inspection approved by management",
    completed: false,
  },
];

describe("InspectionInfoSidebar", () => {
  it("renders details panel with status, type, and scheduled date", () => {
    render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Details")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
    expect(screen.getByText("Submitted")).toBeInTheDocument();
    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Move-Out")).toBeInTheDocument();
  });

  it("renders completed date when present", () => {
    render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Completed")).toBeInTheDocument();
  });

  it("does not render completed date when absent", () => {
    const inspection = { ...baseMockInspection, completedDate: undefined };
    render(
      <InspectionInfoSidebar
        inspection={inspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.queryByText("Completed")).not.toBeInTheDocument();
  });

  it("renders inspector panel with name and email", () => {
    render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Inspector")).toBeInTheDocument();
    expect(screen.getByText("James Carter")).toBeInTheDocument();
    expect(screen.getByText("james@example.com")).toBeInTheDocument();
  });

  it("renders tenant panel with name, email, and acknowledged status", () => {
    render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Tenant")).toBeInTheDocument();
    expect(screen.getByText(/John Smith/)).toBeInTheDocument();
    expect(screen.getByText(/john@example\.com/)).toBeInTheDocument();
    expect(screen.getByText(/Pending/)).toBeInTheDocument();
  });

  it("shows acknowledged date when tenant has acknowledged", () => {
    const inspection = {
      ...baseMockInspection,
      tenantAcknowledgedAt: "2026-07-21T10:00:00Z",
    };

    render(
      <InspectionInfoSidebar
        inspection={inspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.queryByText(/Pending$/)).not.toBeInTheDocument();
  });

  it("renders timeline panel with all items", () => {
    render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Timeline")).toBeInTheDocument();
    expect(screen.getByText("Inspection Scheduled")).toBeInTheDocument();
    expect(screen.getByText("Inspection Started")).toBeInTheDocument();
    expect(screen.getByText("Report Submitted")).toBeInTheDocument();
    expect(screen.getByText("Report Approved")).toBeInTheDocument();
  });

  it("renders refund info when present", () => {
    const inspection = {
      ...baseMockInspection,
      refundInfo: { amount: 150000, currency: "cad", isRefunded: false },
    };

    render(
      <InspectionInfoSidebar
        inspection={inspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Security Deposit")).toBeInTheDocument();
    expect(screen.getByText(/\$.*1,500\.00/)).toBeInTheDocument();
    expect(screen.getByText("Pending Review")).toBeInTheDocument();
  });

  it("shows 'Refunded' badge when refund is completed", () => {
    const inspection = {
      ...baseMockInspection,
      status: InspectionStatus.APPROVED,
      refundInfo: { amount: 1500, currency: "cad", isRefunded: true },
    };

    render(
      <InspectionInfoSidebar
        inspection={inspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Refunded")).toBeInTheDocument();
  });

  it("shows 'Refund Pending' (not 'Refunded') when approved and the refund has not succeeded yet", () => {
    const inspection = {
      ...baseMockInspection,
      status: InspectionStatus.APPROVED,
      refundInfo: {
        amount: 150000,
        proposedRefund: 120000,
        currency: "cad",
        isRefunded: false,
      },
    };

    render(
      <InspectionInfoSidebar
        inspection={inspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Refund Pending")).toBeInTheDocument();
    expect(screen.queryByText("Refunded")).not.toBeInTheDocument();
    expect(screen.queryByText("Withheld")).not.toBeInTheDocument();
  });

  it("treats the full deposit as owed when no proposed refund is set", () => {
    const inspection = {
      ...baseMockInspection,
      status: InspectionStatus.APPROVED,
      refundInfo: { amount: 150000, currency: "cad", isRefunded: false },
    };

    render(
      <InspectionInfoSidebar
        inspection={inspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Refund Pending")).toBeInTheDocument();
  });

  it("shows 'Withheld' badge when approved with a zero refund", () => {
    const inspection = {
      ...baseMockInspection,
      status: InspectionStatus.APPROVED,
      refundInfo: {
        amount: 150000,
        proposedRefund: 0,
        currency: "cad",
        isRefunded: false,
      },
    };

    render(
      <InspectionInfoSidebar
        inspection={inspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Withheld")).toBeInTheDocument();
  });

  it("does not render refund section when refundInfo is absent", () => {
    render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.queryByText("Security Deposit")).not.toBeInTheDocument();
  });

  it("has correct CSS class structure", () => {
    const { container } = render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(container.querySelector(".inspection-sidebar")).toBeInTheDocument();

    const panels = container.querySelectorAll(".sidebar-panel");
    expect(panels.length).toBeGreaterThanOrEqual(4);

    expect(
      container.querySelector(".inspection-sidebar-info")
    ).toBeInTheDocument();
    expect(container.querySelectorAll(".inspection-person-card").length).toBe(
      2
    );
  });

  it("hides tenant section when showTenantInfo is false", () => {
    render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
        showTenantInfo={false}
      />
    );

    expect(screen.queryByText("Tenant")).not.toBeInTheDocument();
    expect(screen.queryByText(/John Smith/)).not.toBeInTheDocument();
    expect(screen.queryByText(/john@example\.com/)).not.toBeInTheDocument();
    // Inspector should still show
    expect(screen.getByText("Inspector")).toBeInTheDocument();
    expect(screen.getByText("James Carter")).toBeInTheDocument();
  });

  it("shows tenant section by default (showTenantInfo not provided)", () => {
    render(
      <InspectionInfoSidebar
        inspection={baseMockInspection}
        timelineItems={mockTimelineItems}
      />
    );

    expect(screen.getByText("Tenant")).toBeInTheDocument();
    expect(screen.getByText(/John Smith/)).toBeInTheDocument();
  });
});
