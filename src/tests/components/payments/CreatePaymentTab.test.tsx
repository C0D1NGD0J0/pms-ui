import React from "react";
import { TabsContext } from "@components/Tab/hook";
import { PaymentRecordType } from "@interfaces/payment.interface";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { PaymentTemplate } from "@app/(protectedRoutes)/payments/[cuid]/hooks/useCreatePaymentTab";
import { CreatePaymentTab } from "@app/(protectedRoutes)/payments/[cuid]/components/CreatePaymentTab";

jest.mock(
  "@app/(protectedRoutes)/payments/[cuid]/hooks/useCreatePaymentTab",
  () => ({
    useCreatePaymentTab: jest.fn(),
    TEMPLATE_OPTIONS: [
      { label: "Monthly Rent", value: "monthly_rent" },
      { label: "First Month Bundle (rent + deposits)", value: "first_month" },
      { label: "Last Month (Prorated)", value: "last_month" },
      { label: "Maintenance Charge", value: "maintenance" },
      { label: "Late Fee", value: "late_fee" },
    ],
  })
);

import { useCreatePaymentTab } from "@app/(protectedRoutes)/payments/[cuid]/hooks/useCreatePaymentTab";

const mockUseCreatePaymentTab = useCreatePaymentTab as jest.MockedFunction<
  typeof useCreatePaymentTab
>;

const mockHandleSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());

const makeMockForm = (
  errors: Record<string, string> = {},
  touched: Record<string, boolean> = {}
) => ({
  values: {} as any,
  errors,
  setFieldValue: jest.fn(),
  isTouched: jest.fn((field: string) => touched[field] ?? false),
  validate: jest.fn(() => ({ hasErrors: false })),
  reset: jest.fn(),
  isDirty: jest.fn(() => false),
  getInputProps: jest.fn(),
  setValues: jest.fn(),
  resetDirty: jest.fn(),
  setFieldError: jest.fn(),
});

const makeReturn = (overrides: Record<string, any> = {}) => {
  const errors = overrides.errors ?? {};
  const touched = overrides.touched ?? {};
  const mockForm = makeMockForm(errors, touched);

  return {
    selectedValue: "",
    template: "monthly_rent" as PaymentTemplate,
    paymentType: PaymentRecordType.RENT,
    dueDate: "",
    daysLate: "",
    notes: "",
    notifyByEmail: false,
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
    isLoadingDetail: false,
    feePreview: null,
    leaseDetail: undefined,
    isFirstPayment: false,
    handleSubmit: mockHandleSubmit,
    ...overrides,
    form: overrides.form ?? mockForm,
  } as any;
};

describe("CreatePaymentTab", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    jest.clearAllMocks();
    mockUseCreatePaymentTab.mockReturnValue(makeReturn());
  });

  const tabsContextValue = {
    activeTabId: "create-payment",
    setActiveTabId: jest.fn(),
    registerTab: jest.fn(),
  };

  const renderComponent = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <TabsContext.Provider value={tabsContextValue}>
          <CreatePaymentTab cuid="test-cuid" />
        </TabsContext.Provider>
      </QueryClientProvider>
    );

  it("should render the lease selector and due date field", () => {
    renderComponent();
    expect(screen.getByText("Lease")).toBeInTheDocument();
    expect(screen.getAllByText("When payment is due").length).toBeGreaterThan(
      0
    );
  });

  it("should call useCreatePaymentTab with the cuid", () => {
    renderComponent();
    expect(mockUseCreatePaymentTab).toHaveBeenCalledWith(
      "test-cuid",
      expect.any(Object)
    );
  });

  it("should not show template selector when no lease is selected", () => {
    renderComponent();
    expect(screen.queryByText("What to Charge")).not.toBeInTheDocument();
  });

  it("should show template selector when a lease is selected", () => {
    mockUseCreatePaymentTab.mockReturnValue(
      makeReturn({ selectedValue: "lease:lease_1" })
    );
    renderComponent();
    expect(screen.getByText("What to Charge")).toBeInTheDocument();
  });

  it("should not show days late field for monthly_rent template", () => {
    mockUseCreatePaymentTab.mockReturnValue(
      makeReturn({ selectedValue: "lease:lease_1", template: "monthly_rent" })
    );
    renderComponent();
    expect(screen.queryByLabelText(/days late/i)).not.toBeInTheDocument();
  });

  it("should show days late field for late_fee template", () => {
    mockUseCreatePaymentTab.mockReturnValue(
      makeReturn({
        selectedValue: "lease:lease_1",
        template: "late_fee",
        paymentType: PaymentRecordType.LATE_FEE,
      })
    );
    renderComponent();
    expect(screen.getByLabelText(/days late/i)).toBeInTheDocument();
  });

  it("should show billing period notice for monthly_rent template with due date", () => {
    mockUseCreatePaymentTab.mockReturnValue(
      makeReturn({
        selectedValue: "lease:lease_1",
        template: "monthly_rent",
        dueDate: "2025-05-01",
      })
    );
    renderComponent();
    expect(screen.getByText(/billing period:/i)).toBeInTheDocument();
  });

  it("should not show billing period notice when due date is empty", () => {
    renderComponent();
    expect(screen.queryByText(/billing period:/i)).not.toBeInTheDocument();
  });

  it("should show skeleton when lease detail is loading", () => {
    mockUseCreatePaymentTab.mockReturnValue(
      makeReturn({ selectedValue: "lease:lease_1", isLoadingDetail: true })
    );
    renderComponent();
    expect(document.querySelector(".pms-skeleton")).toBeInTheDocument();
  });

  it("should display validation errors from the form", () => {
    mockUseCreatePaymentTab.mockReturnValue(
      makeReturn({
        errors: {
          selectedValue: "Please select a lease",
          dueDate: "Due date is required",
        },
        touched: { selectedValue: true, dueDate: true },
      })
    );
    renderComponent();
    expect(screen.getByText(/please select a lease/i)).toBeInTheDocument();
    expect(screen.getByText(/due date is required/i)).toBeInTheDocument();
  });

  it("should call handleSubmit when form is submitted", () => {
    renderComponent();
    const submitButton = screen.getByRole("button", {
      name: /create payment request/i,
    });
    fireEvent.click(submitButton);
    expect(mockHandleSubmit).toHaveBeenCalled();
  });

  it("should call form.reset when reset button is clicked", () => {
    const ret = makeReturn();
    mockUseCreatePaymentTab.mockReturnValue(ret);
    renderComponent();
    const resetButton = screen.getByRole("button", { name: /reset/i });
    fireEvent.click(resetButton);
    expect(ret.form.reset).toHaveBeenCalled();
  });

  it("should show 'Create (Full Month)' label for last_month template", () => {
    mockUseCreatePaymentTab.mockReturnValue(
      makeReturn({ selectedValue: "lease:lease_1", template: "last_month" })
    );
    renderComponent();
    expect(screen.getByText(/create \(full month\)/i)).toBeInTheDocument();
  });

  it("should show email notification checkbox", () => {
    renderComponent();
    expect(
      screen.getByText(/also send an email notification/i)
    ).toBeInTheDocument();
  });
});
