import React from "react";
import { render, screen } from "@testing-library/react";
import type { ExpenseItem } from "@interfaces/expense.interface";
import { ExpenseDetailView } from "@app/(protectedRoutes)/payments/[cuid]/expenses/[expuid]/view";

jest.mock(
  "@app/(protectedRoutes)/payments/[cuid]/expenses/[expuid]/components/EditExpenseModal",
  () => ({ EditExpenseModal: () => null })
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

const renderView = (expense: ExpenseItem) =>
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
      ExternalLinkModal={null}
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
