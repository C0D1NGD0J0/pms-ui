import React from "react";
import type { RenewalRequest } from "@interfaces/offboarding.interface";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import { RenewalRequestReviewModal } from "@app/(protectedRoutes)/leases/[cuid]/components/RenewalRequestReviewModal";

jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: any) => node,
}));

const renewalRequest: RenewalRequest = {
  status: "pending",
  requestedTermMonths: 12,
  message: "Happy to stay another year",
  submittedAt: "2026-10-01T00:00:00.000Z",
  holdUntil: "2026-11-15T00:00:00.000Z",
};

const renderModal = ({
  onApprove = jest.fn().mockResolvedValue(undefined),
  onReject = jest.fn().mockResolvedValue(undefined),
} = {}) => {
  const onClose = jest.fn();
  const view = render(
    <RenewalRequestReviewModal
      isOpen={true}
      onClose={onClose}
      onApprove={onApprove}
      onReject={onReject}
      renewalRequest={renewalRequest}
      currentEndDate="2026-12-31T00:00:00.000Z"
      leaseNumber="L-001"
      propertyAddress="123 Main St"
      tenantName="Jane Tenant"
    />
  );
  const reason = view.container.querySelector(
    "#rejection-reason"
  ) as HTMLTextAreaElement;
  return { ...view, onApprove, onReject, onClose, reason };
};

describe("RenewalRequestReviewModal", () => {
  it("shows the request and the proposed new term", () => {
    renderModal();

    expect(screen.getByText("Jane Tenant")).toBeInTheDocument();
    expect(screen.getByText("12 months")).toBeInTheDocument();
    expect(screen.getByText("Jan 1, 2027 – Jan 1, 2028")).toBeInTheDocument();
    expect(screen.getByText("Happy to stay another year")).toBeInTheDocument();
    expect(screen.getByText("Nov 15, 2026")).toBeInTheDocument();
  });

  it("requires a rejection reason of at least 10 characters", async () => {
    const { reason, onReject } = renderModal();

    fireEvent.change(reason, { target: { value: "No" } });
    fireEvent.click(screen.getByRole("button", { name: /Reject/ }));

    expect(
      await screen.findByText("Rejection reason must be at least 10 characters")
    ).toBeInTheDocument();
    expect(onReject).not.toHaveBeenCalled();
  });

  it("rejects with the trimmed reason and closes on success", async () => {
    const { reason, onReject, onClose } = renderModal();

    fireEvent.change(reason, {
      target: { value: "  Unit is being renovated next year  " },
    });
    fireEvent.click(screen.getByRole("button", { name: /Reject/ }));

    await waitFor(() =>
      expect(onReject).toHaveBeenCalledWith({
        rejectionReason: "Unit is being renovated next year",
      })
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("approves without needing a reason", async () => {
    const { onApprove, onClose } = renderModal();

    fireEvent.click(
      screen.getByRole("button", { name: /Approve & Create Draft/ })
    );

    await waitFor(() => expect(onApprove).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("stays open when the decision fails", async () => {
    const onApprove = jest.fn().mockRejectedValue(new Error("400"));
    const { onClose } = renderModal({ onApprove });

    fireEvent.click(
      screen.getByRole("button", { name: /Approve & Create Draft/ })
    );

    await waitFor(() => expect(onApprove).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
  });
});
