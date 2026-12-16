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

  it("should not render when isOpen is false", () => {
    render(<PayoutSetupModal {...defaultProps} isOpen={false} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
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
    it("should show loading text and disable Cancel when isInitiating is true", () => {
      render(<PayoutSetupModal {...defaultProps} isInitiating={true} />);

      expect(screen.getByText("Connecting...")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /cancel/i })).toBeDisabled();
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
