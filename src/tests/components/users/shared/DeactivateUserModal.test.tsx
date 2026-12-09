import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { DeactivateUserModal } from "@components/UserManagement/DeactivateUserModal";

describe("DeactivateUserModal", () => {
  const defaultProps = {
    isOpen: true,
    userName: "John Doe",
    userType: "employee" as const,
    onClose: jest.fn(),
    onConfirm: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should not render modal when isOpen is false", () => {
    render(<DeactivateUserModal {...defaultProps} isOpen={false} />);

    expect(
      screen.queryByText(/are you sure you want to remove/i)
    ).not.toBeInTheDocument();
  });

  describe("User Type Specific Content", () => {
    it("should show employee-specific actions", () => {
      render(<DeactivateUserModal {...defaultProps} userType="employee" />);

      expect(screen.getByText(/free up 1 seat/i)).toBeInTheDocument();
      expect(
        screen.getByText(/disconnect them from this client/i)
      ).toBeInTheDocument();
    });

    it("should show tenant-specific actions", () => {
      render(<DeactivateUserModal {...defaultProps} userType="tenant" />);

      expect(
        screen.getByText(/validate no active leases exist/i)
      ).toBeInTheDocument();
    });

    it("should show vendor-specific actions", () => {
      render(<DeactivateUserModal {...defaultProps} userType="vendor" />);

      expect(
        screen.getByText(/disconnect them from this client/i)
      ).toBeInTheDocument();
      expect(screen.queryByText(/free up 1 seat/i)).not.toBeInTheDocument();
    });
  });

  describe("Warnings", () => {
    it("should display warning section when warnings present", () => {
      render(
        <DeactivateUserModal {...defaultProps} warnings={["Warning message"]} />
      );

      expect(screen.getByText("⚠️ Warning:")).toBeInTheDocument();
      expect(screen.getAllByText("Warning message").length).toBeGreaterThan(0);
    });

    it("should not show warnings section when warnings array is empty", () => {
      render(<DeactivateUserModal {...defaultProps} warnings={[]} />);

      expect(screen.queryByText("⚠️ Warning:")).not.toBeInTheDocument();
    });
  });

  describe("Error Handling", () => {
    it("should call error action onClick when error action button clicked", () => {
      const errorAction = {
        label: "View Leases",
        onClick: jest.fn(),
      };

      render(
        <DeactivateUserModal
          {...defaultProps}
          errorMessage="Active lease error"
          errorAction={errorAction}
        />
      );

      fireEvent.click(screen.getByText("View Leases"));
      expect(errorAction.onClick).toHaveBeenCalledTimes(1);
    });

    it("should show error and hide confirm button when error message present", () => {
      render(
        <DeactivateUserModal
          {...defaultProps}
          errorMessage="Some error occurred"
        />
      );

      expect(screen.getByText("Some error occurred")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /^remove employee$/i })
      ).not.toBeInTheDocument();
    });
  });

  describe("Button Interactions", () => {
    it("should call onConfirm when confirm button is clicked", () => {
      render(<DeactivateUserModal {...defaultProps} />);

      fireEvent.click(
        screen.getByRole("button", { name: /^remove employee$/i })
      );

      expect(defaultProps.onConfirm).toHaveBeenCalledTimes(1);
    });

    it("should call onClose when cancel button is clicked", () => {
      render(<DeactivateUserModal {...defaultProps} />);

      fireEvent.click(screen.getByText(/cancel/i));

      expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    });

    it("should show loading text and disable confirm button when isSubmitting", () => {
      render(<DeactivateUserModal {...defaultProps} isSubmitting={true} />);

      expect(
        screen.getByText(/removing\.\.\./i).closest("button")
      ).toBeDisabled();
      expect(
        screen.queryByRole("button", { name: /^remove employee$/i })
      ).not.toBeInTheDocument();
    });
  });
});
