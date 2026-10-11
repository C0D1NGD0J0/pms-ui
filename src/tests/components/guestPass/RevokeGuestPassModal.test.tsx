import React from "react";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { RevokeGuestPassModal } from "@components/GuestPass";

const renderModal = (onConfirm = jest.fn()) => {
  render(
    <RevokeGuestPassModal
      isOpen
      visitorName="Ada Visitor"
      onClose={jest.fn()}
      onConfirm={onConfirm}
    />
  );
  return { onConfirm };
};

const typeReason = (value: string) =>
  fireEvent.change(screen.getByLabelText(/Reason for revocation/i), {
    target: { value },
  });

const clickRevoke = () =>
  fireEvent.click(screen.getByRole("button", { name: "Revoke Pass" }));

describe("RevokeGuestPassModal", () => {
  it("shows the confirm message and the visitor being revoked", () => {
    renderModal();

    expect(screen.getByText("Revoke Guest Pass")).toBeInTheDocument();
    expect(screen.getByText("Ada Visitor")).toBeInTheDocument();
    expect(screen.getByText("0/500 characters")).toBeInTheDocument();
  });

  it("confirms without a reason when the field is left empty", () => {
    const { onConfirm } = renderModal();

    clickRevoke();

    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });

  it("treats a whitespace-only reason as no reason", () => {
    const { onConfirm } = renderModal();

    typeReason("    ");
    clickRevoke();

    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });

  it("sends the trimmed reason", () => {
    const { onConfirm } = renderModal();

    typeReason("  Visitor cancelled  ");
    clickRevoke();

    expect(onConfirm).toHaveBeenCalledWith("Visitor cancelled");
    expect(screen.getByText("17/500 characters")).toBeInTheDocument();
  });

  it("accepts a reason of exactly 500 characters", () => {
    const { onConfirm } = renderModal();
    const reason = "a".repeat(500);

    typeReason(reason);
    clickRevoke();

    expect(onConfirm).toHaveBeenCalledWith(reason);
  });

  it("blocks a reason longer than 500 characters", () => {
    const { onConfirm } = renderModal();

    typeReason("a".repeat(501));

    expect(
      screen.getByText("Reason must be 500 characters or fewer")
    ).toBeInTheDocument();
    const revokeButton = screen.getByRole("button", { name: "Revoke Pass" });
    expect(revokeButton).toBeDisabled();

    fireEvent.click(revokeButton);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
