import React from "react";
import type { ExpenseItem } from "@interfaces/expense.interface";
import { fireEvent, render, screen } from "@testing-library/react";
import { ExpenseDetailView } from "@app/(protectedRoutes)/payments/[cuid]/expenses/[expuid]/view";

jest.mock(
  "@app/(protectedRoutes)/payments/[cuid]/expenses/[expuid]/components/EditExpenseModal",
  () => ({ EditExpenseModal: () => null })
);
jest.mock(
  "@app/(protectedRoutes)/payments/[cuid]/expenses/[expuid]/components/AttachReceiptModal",
  () => ({
    AttachReceiptModal: ({ isOpen }: { isOpen: boolean }) =>
      isOpen ? <div data-testid="attach-receipt-modal" /> : null,
  })
);

const baseExpense: ExpenseItem = {
  expuid: "EXP001",
  cuid: "CUID001",
  pid: "PID001",
  property: { pid: "PID001", name: "Maple Court" },
  unit: null,
  amount: 25000,
  currency: "USD",
  category: "utilities",
  date: "2026-05-01T00:00:00.000Z",
  description: "Water bill",
  paymentMethod: "cash",
  createdBy: { uid: "AUTHORUID001", displayName: "Pat Manager" },
  createdAt: "2026-05-01T00:00:00.000Z",
  updatedAt: "2026-05-01T00:00:00.000Z",
};

const renderView = (
  expense: ExpenseItem,
  overrides: Partial<React.ComponentProps<typeof ExpenseDetailView>> = {}
) =>
  render(
    <ExpenseDetailView
      cuid="CUID001"
      expuid="EXP001"
      expense={expense}
      isLoading={false}
      isDeleting={false}
      showEditModal={false}
      setShowEditModal={jest.fn()}
      showDeleteConfirm={false}
      setShowDeleteConfirm={jest.fn()}
      breadcrumbItems={[]}
      canEdit={false}
      canDelete={false}
      hasReceipt={false}
      handleBack={jest.fn()}
      handleDelete={jest.fn()}
      handleViewReceipt={jest.fn()}
      showReceiptModal={false}
      setShowReceiptModal={jest.fn()}
      attachReceipt={jest.fn()}
      isUploadingReceipt={false}
      handleReceiptFileError={jest.fn()}
      ExternalLinkModal={null}
      {...overrides}
    />
  );

describe("ExpenseDetailView — created by", () => {
  it("shows the author's display name from the public createdBy shape", () => {
    renderView(baseExpense);
    expect(screen.getByText("Pat Manager")).toBeInTheDocument();
  });

  it("falls back to a dash when the author is unknown", () => {
    renderView({ ...baseExpense, createdBy: null });
    expect(screen.queryByText("Pat Manager")).not.toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});

describe("ExpenseDetailView — receipt", () => {
  it("offers Attach Receipt to editors and opens the upload dialog", () => {
    const setShowReceiptModal = jest.fn();
    renderView(baseExpense, { canEdit: true, setShowReceiptModal });

    fireEvent.click(screen.getByRole("button", { name: "Attach Receipt" }));
    expect(setShowReceiptModal).toHaveBeenCalledWith(true);
  });

  it("offers Replace Receipt and View Receipt once one is attached", () => {
    renderView(baseExpense, { canEdit: true, hasReceipt: true });

    expect(
      screen.getByRole("button", { name: "Replace Receipt" })
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "View Receipt" }).length
    ).toBeGreaterThan(0);
  });

  it("hides the upload for people who can't edit the expense", () => {
    renderView(baseExpense, { canEdit: false });

    expect(
      screen.queryByRole("button", { name: /attach receipt/i })
    ).not.toBeInTheDocument();
  });

  it("shows the upload dialog when open", () => {
    renderView(baseExpense, { canEdit: true, showReceiptModal: true });

    expect(screen.getByTestId("attach-receipt-modal")).toBeInTheDocument();
  });
});
