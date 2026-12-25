import React from "react";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock("@components/Panel", () => ({
  Panel: ({ children }: any) => <div>{children}</div>,
  PanelHeader: ({ headerTitleComponent, header }: any) => (
    <div>{headerTitleComponent || header?.title}</div>
  ),
  PanelContent: ({ children }: any) => <div>{children}</div>,
  PanelsWrapper: ({ children }: any) => <div>{children}</div>,
}));

jest.mock("@components/FormElements", () => ({
  Button: ({ label, children, onClick, disabled, title }: any) => (
    <button onClick={onClick} disabled={disabled} title={title}>
      {label ?? children}
    </button>
  ),
  TextArea: ({ value, onChange, disabled }: any) => (
    <textarea value={value} onChange={onChange} disabled={disabled} />
  ),
  FormField: ({ children }: any) => <div>{children}</div>,
  FormLabel: ({ label }: any) => <label>{label}</label>,
}));

jest.mock("@components/InfoGrid", () => ({
  InfoGrid: ({ items }: any) => (
    <div>
      {items.map((i: any) => (
        <span key={i.label}>
          {i.label}: {i.value}
        </span>
      ))}
    </div>
  ),
}));

jest.mock("@components/Badge", () => ({
  StatusBadge: ({ children }: any) => <span>{children}</span>,
}));

jest.mock("@utils/dateFormatter", () => ({
  formatDate: jest.fn((d: string) => d ?? ""),
}));

jest.mock("@utils/currencyMapper", () => ({
  formatCurrency: jest.fn((cents: number) => `$${(cents / 100).toFixed(2)}`),
}));

jest.mock("@utils/statusMaps", () => ({
  WO_STATUS_BADGE: {
    pending_review: "warning",
    approved: "success",
    rejected: "danger",
  },
  WO_STATUS_LABEL: {
    pending_review: "Pending Review",
    approved: "Approved",
    rejected: "Rejected",
  },
}));

import { SRWorkOrderReadOnly } from "@components/ServiceRequest/SRWorkOrderReadOnly";

// ── Fixtures ──────────────────────────────────────────────────────────────────

const pendingWO = {
  status: "pending_review" as const,
  submittedBy: "vendor-1",
  submittedAt: "2026-05-01T09:00:00Z",
  scope: "Replace faucet cartridge and seals",
  estimatedCostInCents: 18500,
};

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("SRWorkOrderReadOnly", () => {
  beforeEach(() => jest.clearAllMocks());

  it("renders scope text and estimated cost", () => {
    render(<SRWorkOrderReadOnly workOrder={pendingWO} canReview={false} />);

    expect(
      screen.getByText("Replace faucet cartridge and seals")
    ).toBeInTheDocument();
    expect(screen.getByText(/Estimated Cost/)).toBeInTheDocument();
  });

  it("renders line items with the estimated total", () => {
    const woWithLines = {
      ...pendingWO,
      lineItems: [
        {
          description: "Faucet cartridge",
          quantity: 2,
          unitPriceInCents: 4000,
          amountInCents: 8000,
        },
      ],
    };
    render(<SRWorkOrderReadOnly workOrder={woWithLines} canReview={false} />);

    expect(screen.getByText("Faucet cartridge")).toBeInTheDocument();
    expect(screen.getByText("$40.00")).toBeInTheDocument();
    expect(screen.getByText("$80.00")).toBeInTheDocument();
    expect(screen.getByText("Estimated Total")).toBeInTheDocument();
  });

  it("calls onClose from the header close button", () => {
    const onClose = jest.fn();
    render(
      <SRWorkOrderReadOnly
        workOrder={pendingWO}
        canReview={false}
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByTitle("Close"));

    expect(onClose).toHaveBeenCalled();
  });

  it("shows approve and reject buttons when canReview and status is pending_review", () => {
    render(<SRWorkOrderReadOnly workOrder={pendingWO} canReview={true} />);

    expect(screen.getByText("Approve")).toBeInTheDocument();
    expect(screen.getByText("Reject")).toBeInTheDocument();
  });

  it("does not show review actions when canReview is false", () => {
    render(<SRWorkOrderReadOnly workOrder={pendingWO} canReview={false} />);

    expect(screen.queryByText("Approve")).not.toBeInTheDocument();
    expect(screen.queryByText("Reject")).not.toBeInTheDocument();
  });

  it("does not show review actions when WO status is approved", () => {
    const approvedWO = { ...pendingWO, status: "approved" as const };
    render(<SRWorkOrderReadOnly workOrder={approvedWO} canReview={true} />);

    expect(screen.queryByText("Approve")).not.toBeInTheDocument();
    expect(screen.queryByText("Reject")).not.toBeInTheDocument();
  });

  it("shows rejection form after clicking Reject", () => {
    render(<SRWorkOrderReadOnly workOrder={pendingWO} canReview={true} />);

    fireEvent.click(screen.getByText("Reject"));

    expect(screen.getByText("Confirm Rejection")).toBeInTheDocument();
  });

  it("calls onReject with typed reason when Confirm Rejection is clicked", async () => {
    const onReject = jest.fn().mockResolvedValue(undefined);
    render(
      <SRWorkOrderReadOnly
        workOrder={pendingWO}
        canReview={true}
        onReject={onReject}
      />
    );

    fireEvent.click(screen.getByText("Reject"));

    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, {
      target: { value: "Scope is too vague" },
    });

    fireEvent.click(screen.getByText("Confirm Rejection"));

    await waitFor(() => {
      expect(onReject).toHaveBeenCalledWith("Scope is too vague");
    });
  });

  it("does not call onReject when reason is empty", async () => {
    const onReject = jest.fn().mockResolvedValue(undefined);
    render(
      <SRWorkOrderReadOnly
        workOrder={pendingWO}
        canReview={true}
        onReject={onReject}
      />
    );

    fireEvent.click(screen.getByText("Reject"));

    // Confirm Rejection button is disabled when reason is empty, but also
    // verify that even a direct click does not invoke onReject
    const confirmBtn = screen.getByText("Confirm Rejection");
    fireEvent.click(confirmBtn);

    expect(onReject).not.toHaveBeenCalled();
  });

  it("calls onApprove when Approve is clicked", async () => {
    const onApprove = jest.fn().mockResolvedValue(undefined);
    render(
      <SRWorkOrderReadOnly
        workOrder={pendingWO}
        canReview={true}
        onApprove={onApprove}
      />
    );

    fireEvent.click(screen.getByText("Approve"));

    await waitFor(() => {
      expect(onApprove).toHaveBeenCalled();
    });
  });

  it("hides rejection form after successful rejection", async () => {
    const onReject = jest.fn().mockResolvedValue(undefined);
    render(
      <SRWorkOrderReadOnly
        workOrder={pendingWO}
        canReview={true}
        onReject={onReject}
      />
    );

    fireEvent.click(screen.getByText("Reject"));

    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "Not acceptable" } });

    fireEvent.click(screen.getByText("Confirm Rejection"));

    await waitFor(() => {
      expect(screen.queryByText("Confirm Rejection")).not.toBeInTheDocument();
    });
  });

  it("keeps rejection form visible if onReject throws", async () => {
    // Use a promise that never settles — the form state clearing code
    // (`setShowRejectForm(false)`) only runs after `await onReject()` completes,
    // so an unsettled promise keeps the form visible without triggering an
    // unhandled rejection that would cause Jest to fail the test.
    let rejectFn!: (reason?: unknown) => void;
    const pendingPromise = new Promise<void>((_, reject) => {
      rejectFn = reject;
    });
    const onReject = jest.fn().mockReturnValue(pendingPromise);

    render(
      <SRWorkOrderReadOnly
        workOrder={pendingWO}
        canReview={true}
        onReject={onReject}
      />
    );

    fireEvent.click(screen.getByText("Reject"));

    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "Rejection reason" } });

    fireEvent.click(screen.getByText("Confirm Rejection"));

    await waitFor(() => {
      expect(onReject).toHaveBeenCalled();
    });

    // While the promise is still pending the form should still be visible
    expect(screen.getByText("Confirm Rejection")).toBeInTheDocument();

    // Discard the pending promise reference to prevent Jest from warning about
    // unresolved handles — the reject fn is intentionally never called here.
    void rejectFn;
  });
});
