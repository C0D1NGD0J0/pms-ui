import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { AutoAdjustmentsConfirmModal } from "@app/(protectedRoutes)/leases/[cuid]/components/AutoAdjustmentsConfirmModal";

jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: React.ReactNode) => node,
}));

const changes = [
  "Annual rent set to $12,000.00 (12 × the monthly rent)",
  "Lease type changed from month-to-month to fixed-term",
];

describe("AutoAdjustmentsConfirmModal", () => {
  it("lists each detail the form changed", () => {
    render(
      <AutoAdjustmentsConfirmModal
        isOpen
        changes={changes}
        onConfirm={jest.fn()}
        onReview={jest.fn()}
      />
    );

    expect(
      screen.getByText("Check the details we filled in")
    ).toBeInTheDocument();
    changes.forEach((change) =>
      expect(screen.getByText(change)).toBeInTheDocument()
    );
  });

  it("continues or goes back to review", () => {
    const onConfirm = jest.fn();
    const onReview = jest.fn();
    render(
      <AutoAdjustmentsConfirmModal
        isOpen
        changes={changes}
        onConfirm={onConfirm}
        onReview={onReview}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Review first" }));
    expect(onReview).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Looks right, continue" })
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("stays hidden until a save needs confirming", () => {
    render(
      <AutoAdjustmentsConfirmModal
        isOpen={false}
        changes={changes}
        onConfirm={jest.fn()}
        onReview={jest.fn()}
      />
    );

    expect(
      screen.queryByText("Check the details we filled in")
    ).not.toBeInTheDocument();
  });
});
