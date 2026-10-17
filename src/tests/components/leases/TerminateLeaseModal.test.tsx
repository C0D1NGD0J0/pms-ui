import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { TerminateLeaseModal } from "@app/(protectedRoutes)/leases/[cuid]/components/TerminateLeaseModal";

jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: any) => node,
}));

const renderModal = (onConfirm = jest.fn()) => {
  const view = render(
    <TerminateLeaseModal
      isOpen={true}
      onClose={jest.fn()}
      onConfirm={onConfirm}
      leaseStartDate="2025-01-01"
      leaseEndDate="2025-12-31"
      securityDeposit={150000}
    />
  );
  return { ...view, onConfirm };
};

const fillTerminationDate = (container: HTMLElement, value: string) => {
  const input = container.querySelector("#terminationDate") as HTMLInputElement;
  fireEvent.change(input, { target: { value } });
};

const fillReason = (container: HTMLElement, value: string) => {
  const textarea = container.querySelector("#reason") as HTMLTextAreaElement;
  fireEvent.change(textarea, { target: { value } });
};

const clickTerminate = (container: HTMLElement) => {
  const submitButton = container.querySelector(".btn-danger") as HTMLElement;
  fireEvent.click(submitButton);
};

describe("TerminateLeaseModal", () => {
  it("sends the reason as terminationReason (the API field name)", () => {
    const { container, onConfirm } = renderModal();

    fillTerminationDate(container, "2025-06-30");
    fillReason(container, "  Tenant relocating for work  ");
    clickTerminate(container);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    const payload = onConfirm.mock.calls[0][0];
    expect(payload).toEqual({
      terminationDate: "2025-06-30",
      terminationReason: "Tenant relocating for work",
      reasonCode: "other",
      refundAmount: undefined,
      notes: undefined,
    });
    expect(payload).not.toHaveProperty("reason");
  });

  it("sends the selected reason category as reasonCode", () => {
    const { container, onConfirm } = renderModal();

    fillTerminationDate(container, "2025-06-30");
    fireEvent.click(container.querySelector("#reasonCode") as HTMLElement);
    fireEvent.click(screen.getByRole("option", { name: "Emergency" }));
    fillReason(container, "Fire made the unit uninhabitable");
    clickTerminate(container);

    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        reasonCode: "emergency",
        terminationReason: "Fire made the unit uninhabitable",
      })
    );
  });

  it("blocks reasons shorter than the API minimum of 10 characters", () => {
    const { container, onConfirm } = renderModal();

    fillTerminationDate(container, "2025-06-30");
    fillReason(container, "Too short");
    clickTerminate(container);

    expect(onConfirm).not.toHaveBeenCalled();
    expect(
      screen.getByText("Termination reason must be at least 10 characters")
    ).toBeInTheDocument();
  });
});
