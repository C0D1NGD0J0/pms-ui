import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { TenantFeedbackModal } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/service-requests/components/TenantFeedbackModal";

describe("TenantFeedbackModal", () => {
  const defaultProps = {
    isOpen: true,
    onClose: jest.fn(),
    onSubmit: jest.fn(),
    isSubmitting: false,
  };

  beforeEach(() => jest.clearAllMocks());

  it("renders star rating selector", () => {
    render(<TenantFeedbackModal {...defaultProps} />);
    const stars = screen.getAllByRole("button", { name: /rate \d star/i });
    expect(stars).toHaveLength(5);
  });

  it("shows error when confirming without rating", () => {
    render(<TenantFeedbackModal {...defaultProps} />);
    const confirmBtn = screen.getByRole("button", {
      name: /confirm/i,
    });
    fireEvent.click(confirmBtn);
    expect(
      screen.getByText(/please select a star rating/i)
    ).toBeInTheDocument();
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it("calls onSubmit with confirmed status and rating", () => {
    render(<TenantFeedbackModal {...defaultProps} />);

    // Click 4th star
    const stars = screen.getAllByRole("button", { name: /rate \d star/i });
    fireEvent.click(stars[3]);

    const confirmBtn = screen.getByRole("button", {
      name: /confirm/i,
    });
    fireEvent.click(confirmBtn);

    expect(defaultProps.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "confirmed",
        rating: 4,
      })
    );
  });

  it("calls onSubmit with disputed status", () => {
    render(<TenantFeedbackModal {...defaultProps} />);

    // Type a comment
    const textarea = screen.getByPlaceholderText(/any additional feedback/i);
    fireEvent.change(textarea, {
      target: { value: "Work was incomplete" },
    });

    const disputeBtn = screen.getByRole("button", { name: /dispute/i });
    fireEvent.click(disputeBtn);

    expect(defaultProps.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "disputed",
        comment: "Work was incomplete",
      })
    );
  });

  it("disables buttons when submitting", () => {
    render(<TenantFeedbackModal {...defaultProps} isSubmitting={true} />);
    const buttons = screen.getAllByRole("button");
    const actionButtons = buttons.filter(
      (b) =>
        b.textContent?.includes("Confirm") || b.textContent?.includes("Dispute")
    );
    actionButtons.forEach((btn) => {
      expect(btn).toBeDisabled();
    });
  });
});
