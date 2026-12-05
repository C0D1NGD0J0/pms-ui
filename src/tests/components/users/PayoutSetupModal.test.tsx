import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { PayoutSetupModal } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/dashboard/components/PayoutSetupModal";

describe("PayoutSetupModal", () => {
  const defaultProps = {
    isOpen: true,
    isInitiating: false,
    onClose: jest.fn(),
    onSetup: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Rendering", () => {
    it("should render the modal when isOpen is true", () => {
      render(<PayoutSetupModal {...defaultProps} />);

      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("should not render when isOpen is false", () => {
      render(<PayoutSetupModal {...defaultProps} isOpen={false} />);

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("should display the modal title", () => {
      render(<PayoutSetupModal {...defaultProps} />);

      expect(screen.getByText("Set Up Payout Account")).toBeInTheDocument();
    });

    it("should display the description text", () => {
      render(<PayoutSetupModal {...defaultProps} />);

      expect(
        screen.getByText(/complete a quick identity verification/i)
      ).toBeInTheDocument();
    });

    it("should render the checklist items", () => {
      render(<PayoutSetupModal {...defaultProps} />);

      expect(
        screen.getByText("Business or personal information")
      ).toBeInTheDocument();
      expect(screen.getByText("Bank account details")).toBeInTheDocument();
      expect(screen.getByText("Identity verification")).toBeInTheDocument();
    });

    it("should display the redirect note", () => {
      render(<PayoutSetupModal {...defaultProps} />);

      expect(
        screen.getByText(/redirected to a secure page/i)
      ).toBeInTheDocument();
    });
  });

  describe("Button interactions", () => {
    it("should call onSetup when Complete Setup is clicked", () => {
      render(<PayoutSetupModal {...defaultProps} />);

      fireEvent.click(screen.getByRole("button", { name: /complete setup/i }));

      expect(defaultProps.onSetup).toHaveBeenCalledTimes(1);
    });

    it("should call onClose when Cancel is clicked", () => {
      render(<PayoutSetupModal {...defaultProps} />);

      fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

      expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("Loading state", () => {
    it("should show loading text when isInitiating is true", () => {
      render(<PayoutSetupModal {...defaultProps} isInitiating={true} />);

      expect(screen.getByText("Connecting...")).toBeInTheDocument();
    });

    it("should disable Cancel button when isInitiating is true", () => {
      render(<PayoutSetupModal {...defaultProps} isInitiating={true} />);

      const cancelButton = screen.getByRole("button", { name: /cancel/i });
      expect(cancelButton).toBeDisabled();
    });

    it("should not show loading text when isInitiating is false", () => {
      render(<PayoutSetupModal {...defaultProps} isInitiating={false} />);

      expect(screen.queryByText("Connecting...")).not.toBeInTheDocument();
      expect(screen.getByText("Complete Setup")).toBeInTheDocument();
    });
  });
});

describe("PayoutSetupModal — bank transfer (Paystack vendors)", () => {
  it("asks for a bank account instead of an identity check", () => {
    const onSetup = jest.fn();
    render(
      <PayoutSetupModal
        isOpen
        isInitiating={false}
        onClose={jest.fn()}
        onSetup={onSetup}
        isBankTransfer
      />
    );

    expect(screen.getByText(/no ID documents needed/)).toBeInTheDocument();
    expect(screen.queryByText("Identity verification")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Add bank account"));
    expect(onSetup).toHaveBeenCalled();
  });
});
