import React from "react";
import { render, screen } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { LogExpenseModal } from "@app/(protectedRoutes)/payments/[cuid]/components/LogExpenseModal";

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@services/property", () => ({
  propertyService: {
    getClientProperties: jest.fn().mockResolvedValue({ items: [] }),
  },
}));
jest.mock(
  "@app/(protectedRoutes)/payments/[cuid]/hooks/useLogExpenseForm",
  () => ({
    useLogExpenseForm: () => ({
      form: {
        values: {
          pid: "",
          category: "",
          paymentMethod: "",
          date: "",
          amount: 0,
          description: "",
          vendor: "",
          notes: "",
        },
        errors: {},
        isTouched: () => false,
        setFieldValue: jest.fn(),
      },
      isSubmitting: false,
      handleSubmit: jest.fn(),
      handleReset: jest.fn(),
      setReceiptFile: jest.fn(),
    }),
  })
);

const renderModal = (currency?: string) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LogExpenseModal
        cuid="CUID01"
        isOpen
        onClose={jest.fn()}
        currency={currency}
      />
    </QueryClientProvider>
  );

describe("LogExpenseModal — amount currency", () => {
  it("labels the amount in the account's currency", () => {
    renderModal("CAD");
    expect(screen.getByText("Amount (CAD)")).toBeInTheDocument();
  });

  it("falls back to USD when no currency is known", () => {
    renderModal();
    expect(screen.getByText("Amount (USD)")).toBeInTheDocument();
  });
});
