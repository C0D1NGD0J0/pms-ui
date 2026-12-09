import React from "react";
import { IInvitationDocument } from "@src/interfaces";
import { fireEvent, render, screen } from "@testing-library/react";
import { InvitationDetails } from "@app/(auth)/invite/[cuid]/components/InvitationDetails";

// Mock Button component
jest.mock("@components/FormElements", () => ({
  Button: ({ label, onClick, className }: any) => (
    <button onClick={onClick} className={className}>
      <span>{label}</span>
    </button>
  ),
}));

const defaultInvitation: IInvitationDocument = {
  personalInfo: {
    firstName: "John",
    lastName: "Doe",
    phoneNumber: "+1234567890",
  },
  status: "pending",
  inviteeEmail: "test@example.com",
  role: "staff",
  invitedBy: {
    fullname: "Admin User",
    email: "admin@example.com",
  },
  clientId: { cuid: "client-123" },
  invitationToken: "mock-invitation-token",
  iuid: "invite-123",
  expiresAt: new Date("2024-02-15T10:00:00Z"),
} as IInvitationDocument;

const defaultProps = {
  invitation: defaultInvitation,
  // The API sends the client's name next to the invitation, not populated on it
  organizationName: "Test Company",
  onAccept: jest.fn(),
  onDecline: jest.fn(),
};

describe("InvitationDetails Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call onAccept when accept button is clicked", () => {
    render(<InvitationDetails {...defaultProps} />);

    const acceptButton = screen.getByText("Accept Invitation");
    fireEvent.click(acceptButton);

    expect(defaultProps.onAccept).toHaveBeenCalledTimes(1);
  });

  it("should call onDecline when decline button is clicked", () => {
    render(<InvitationDetails {...defaultProps} />);

    const declineButton = screen.getByText("Decline");
    fireEvent.click(declineButton);

    expect(defaultProps.onDecline).toHaveBeenCalledTimes(1);
  });

  it("should render vendor invitation with company name", () => {
    const vendorInvitation: IInvitationDocument = {
      ...defaultInvitation,
      role: "vendor",
      metadata: {
        vendorInfo: {
          companyName: "Vendor Company LLC",
        },
      },
    };

    const props = {
      ...defaultProps,
      invitation: vendorInvitation,
    };

    render(<InvitationDetails {...props} />);

    expect(screen.getByText("vendor")).toBeInTheDocument();
    expect(screen.getByText("Vendor Company LLC")).toBeInTheDocument();
  });

  it("should render expected start date when provided", () => {
    const invitationWithStartDate: IInvitationDocument = {
      ...defaultInvitation,
      metadata: {
        expectedStartDate: new Date("2024-03-01T09:00:00Z"),
      },
    };

    const props = {
      ...defaultProps,
      invitation: invitationWithStartDate,
    };

    render(<InvitationDetails {...props} />);

    expect(screen.getByText("Expected Start:")).toBeInTheDocument();
    expect(screen.getByText("March 1, 2024")).toBeInTheDocument();
  });

  it("should handle invitation without expected start date", () => {
    render(<InvitationDetails {...defaultProps} />);

    expect(screen.queryByText("Expected Start:")).not.toBeInTheDocument();
  });

  it("shows a dash, not a placeholder word, when no organization name is known", () => {
    render(
      <InvitationDetails {...defaultProps} organizationName={undefined} />
    );

    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText("Organization")).not.toBeInTheDocument();
  });

  it("should handle malformed date gracefully", () => {
    const invitationWithBadDate: IInvitationDocument = {
      ...defaultInvitation,
      metadata: {
        expectedStartDate: new Date("invalid-date"),
      },
    };

    const props = {
      ...defaultProps,
      invitation: invitationWithBadDate,
    };

    render(<InvitationDetails {...props} />);

    // Should still render the component without crashing
    expect(screen.getByText("Invited by:")).toBeInTheDocument();
  });
});
