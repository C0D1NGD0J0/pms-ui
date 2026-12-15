import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { AdjustFacilityBalanceModal } from "@app/(protectedRoutes)/leases/[cuid]/components/AdjustFacilityBalanceModal";

const mockAdjustBalance = jest.fn();
jest.mock("@hooks/useFacility", () => ({
  useAdjustFacilityBalance: () => ({
    mutate: mockAdjustBalance,
    isPending: false,
  }),
}));

const renderModal = () =>
  render(
    <AdjustFacilityBalanceModal
      cuid="CUID1"
      wallet={{ luid: "LUID1" }}
      isOpen={true}
      onClose={jest.fn()}
    />
  );

const fill = (amount: string, reason: string) => {
  fireEvent.change(document.getElementById("amount")!, {
    target: { value: amount },
  });
  fireEvent.change(document.getElementById("reason")!, {
    target: { value: reason },
  });
};

const submit = () =>
  fireEvent.submit(document.getElementById("facility-adjust-form")!);

describe("AdjustFacilityBalanceModal", () => {
  beforeEach(() => jest.clearAllMocks());

  it("adds a credit to the wallet with the trimmed reason", () => {
    renderModal();

    fill("25.50", "  Diesel overcharge corrected  ");
    submit();

    expect(mockAdjustBalance).toHaveBeenCalledWith({
      amountInCents: 2550,
      reason: "Diesel overcharge corrected",
    });
  });

  it("takes a debit from the wallet as a negative amount", () => {
    renderModal();

    fireEvent.click(document.getElementById("direction")!);
    fireEvent.click(screen.getByRole("option", { name: "Take from wallet" }));
    fill("10", "Missed security levy");
    submit();

    expect(mockAdjustBalance).toHaveBeenCalledWith({
      amountInCents: -1000,
      reason: "Missed security levy",
    });
  });

  it("refuses a reason the API would reject as too short", () => {
    renderModal();

    fill("10", "ok");
    submit();

    expect(screen.getByText("Use 3 to 500 characters")).toBeInTheDocument();
    expect(mockAdjustBalance).not.toHaveBeenCalled();
  });

  it("refuses an amount above the API's limit", () => {
    renderModal();

    fill("100000001", "Opening balance");
    submit();

    expect(screen.getByText("That amount is too large")).toBeInTheDocument();
    expect(mockAdjustBalance).not.toHaveBeenCalled();
  });

  it("asks for an amount above zero", () => {
    renderModal();

    fill("0", "Opening balance");
    submit();

    expect(screen.getByText("Enter an amount above 0")).toBeInTheDocument();
    expect(mockAdjustBalance).not.toHaveBeenCalled();
  });
});
