import React from "react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { CreatePaymentTab } from "@app/(protectedRoutes)/payments/[cuid]/components/CreatePaymentTab";
import { PaymentRecordType } from "@interfaces/payment.interface";

jest.mock(
  "@app/(protectedRoutes)/payments/[cuid]/hooks/useCreatePaymentTab",
  () => ({ useCreatePaymentTab: jest.fn() })
);

import { useCreatePaymentTab } from "@app/(protectedRoutes)/payments/[cuid]/hooks/useCreatePaymentTab";

const mockUseCreatePaymentTab = useCreatePaymentTab as jest.MockedFunction<
  typeof useCreatePaymentTab
>;

const mockHandleSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
const mockHandleReset = jest.fn();
const mockSetField = {
  selectedValue: jest.fn(),
  paymentType: jest.fn(),
  dueDate: jest.fn(),
  daysLate: jest.fn(),
  notes: jest.fn(),
};

const baseHookReturn = {
  selectedValue: "",
  paymentType: PaymentRecordType.RENT,
  dueDate: "",
  daysLate: "",
  notes: "",
  errors: {},
  touched: {},
  groupedOptions: [
    {
      label: "Active Leases",
      options: [
        { label: "John Doe — 123 Main St · Unit 1A", value: "lease:lease_1" },
        { label: "Jane Smith — 456 Oak Ave", value: "lease:lease_2" },
      ],
    },
  ],
  isCreating: false,
  setField: mockSetField,
  handleSubmit: mockHandleSubmit,
  handleReset: mockHandleReset,
};

describe("CreatePaymentTab", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    mockUseCreatePaymentTab.mockReturnValue(baseHookReturn);
    jest.clearAllMocks();
    mockUseCreatePaymentTab.mockReturnValue(baseHookReturn);
  });

  const renderComponent = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <CreatePaymentTab cuid="test-cuid" />
      </QueryClientProvider>
    );

  it("should render the form with all required fields", () => {
    renderComponent();
    expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    expect(screen.getByText("Payment Type")).toBeInTheDocument();
    expect(screen.getByText("Due Date")).toBeInTheDocument();
    expect(screen.getByText(/create payment request/i)).toBeInTheDocument();
  });

  it("should call useCreatePaymentTab with the cuid", () => {
    renderComponent();
    expect(mockUseCreatePaymentTab).toHaveBeenCalledWith("test-cuid");
  });

  it("should show days late field when payment type is rent", () => {
    renderComponent();
    expect(screen.getByLabelText(/days late/i)).toBeInTheDocument();
  });

  it("should not show days late field for non-rent payment types", () => {
    mockUseCreatePaymentTab.mockReturnValue({
      ...baseHookReturn,
      paymentType: PaymentRecordType.MAINTENANCE,
    });
    renderComponent();
    expect(screen.queryByLabelText(/days late/i)).not.toBeInTheDocument();
  });

  it("should show billing period notice when payment type is rent and due date is set", () => {
    mockUseCreatePaymentTab.mockReturnValue({
      ...baseHookReturn,
      paymentType: PaymentRecordType.RENT,
      dueDate: "2024-02-01",
    });
    renderComponent();
    expect(screen.getByText(/billing period will be set to/i)).toBeInTheDocument();
  });

  it("should not show billing period notice when due date is empty", () => {
    renderComponent();
    expect(screen.queryByText(/billing period will be set to/i)).not.toBeInTheDocument();
  });

  it("should display validation errors from the hook", () => {
    mockUseCreatePaymentTab.mockReturnValue({
      ...baseHookReturn,
      errors: {
        selectedValue: "Lease or tenant is required",
        dueDate: "Due date is required",
      },
      touched: { selectedValue: true, dueDate: true },
    });
    renderComponent();
    expect(screen.getByText(/lease or tenant is required/i)).toBeInTheDocument();
    expect(screen.getByText(/due date is required/i)).toBeInTheDocument();
  });

  it("should call handleSubmit when form is submitted", () => {
    renderComponent();
    const submitButton = screen.getByRole("button", { name: /create payment request/i });
    fireEvent.click(submitButton);
    expect(mockHandleSubmit).toHaveBeenCalled();
  });

  it("should call handleReset when reset button is clicked", () => {
    renderComponent();
    const resetButton = screen.getByRole("button", { name: /reset/i });
    fireEvent.click(resetButton);
    expect(mockHandleReset).toHaveBeenCalled();
  });

  it("should call setField.dueDate when due date input changes", () => {
    renderComponent();
    const dueDateInput = screen.getByLabelText(/due date/i);
    fireEvent.change(dueDateInput, { target: { value: "2024-02-01" } });
    expect(mockSetField.dueDate).toHaveBeenCalledWith("2024-02-01");
  });

  it("should show loading state while creating payment", () => {
    mockUseCreatePaymentTab.mockReturnValue({
      ...baseHookReturn,
      isCreating: true,
    });
    renderComponent();
    expect(screen.getByText(/creating\.\.\./i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /creating\.\.\./i })).toBeDisabled();
  });

  it("should disable all inputs while creating payment", () => {
    mockUseCreatePaymentTab.mockReturnValue({
      ...baseHookReturn,
      isCreating: true,
    });
    renderComponent();
    expect(screen.getByRole("button", { name: /reset/i })).toBeDisabled();
  });
});
