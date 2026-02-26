import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RecordManualPaymentTab } from "@app/(protectedRoutes)/payments/[cuid]/components/RecordManualPaymentTab";
import { paymentService } from "@services/payment";
import { leaseService } from "@services/lease";
import { userService } from "@services/users";

jest.mock("@services/payment");
jest.mock("@services/lease");
jest.mock("@services/users");
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    openNotification: jest.fn(),
  }),
}));

const mockPaymentService = paymentService as jest.Mocked<typeof paymentService>;
const mockLeaseService = leaseService as jest.Mocked<typeof leaseService>;
const mockUserService = userService as jest.Mocked<typeof userService>;

const mockLeases = [
  {
    luid: "lease_1",
    tenant: { uid: "tenant_1", fullName: "John Doe" },
    property: { name: "123 Main St" },
    status: "active",
  },
  {
    luid: "lease_2",
    tenant: { uid: "tenant_2", fullName: "Jane Smith" },
    property: { name: "456 Oak Ave" },
    status: "active",
  },
];

describe("RecordManualPaymentTab", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    mockLeaseService.getFilteredLeases.mockResolvedValue({
      data: mockLeases,
    } as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <RecordManualPaymentTab cuid="test-cuid" />
      </QueryClientProvider>
    );
  };

  it("should render the form with all fields", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/payment type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/payment method/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/amount/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/payment date/i)).toBeInTheDocument();
    expect(screen.getByText(/record payment/i)).toBeInTheDocument();
  });

  it("should load and display leases in dropdown", async () => {
    renderComponent();

    await waitFor(() => {
      expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledWith(
        "test-cuid",
        {
          filter: { status: "active" },
          pagination: { page: 1, limit: 100 },
        }
      );
    });
  });

  it("should show billing period fields when payment type is rent", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/billing month/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/billing year/i)).toBeInTheDocument();
    });
  });

  it("should record manual payment successfully", async () => {
    const mockResponse = {
      success: true,
      data: { pytuid: "pyt_manual_123", status: "paid" },
    };

    mockPaymentService.recordManualPayment.mockResolvedValue(
      mockResponse as any
    );

    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    // Select lease
    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    // Select payment type
    const paymentTypeSelect = screen.getByLabelText(/payment type/i);
    fireEvent.change(paymentTypeSelect, { target: { value: "rent" } });

    // Select payment method
    const paymentMethodSelect = screen.getByLabelText(/payment method/i);
    fireEvent.change(paymentMethodSelect, { target: { value: "cash" } });

    // Enter amount
    const amountInput = screen.getByLabelText(/amount/i);
    fireEvent.change(amountInput, { target: { value: "1500" } });

    // Enter payment date
    const paymentDateInput = screen.getByLabelText(/payment date/i);
    fireEvent.change(paymentDateInput, { target: { value: "2024-02-01" } });

    // Submit form
    const submitButton = screen.getByText(/record payment/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPaymentService.recordManualPayment).toHaveBeenCalled();
      const formData = mockPaymentService.recordManualPayment.mock
        .calls[0][1] as FormData;
      expect(formData.get("leaseId")).toBe("lease_1");
      expect(formData.get("paymentType")).toBe("rent");
      expect(formData.get("paymentMethod")).toBe("cash");
      expect(formData.get("amount")).toBe("150000"); // Converted to cents
    });
  });

  it("should show validation errors for required fields", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    // Submit form without filling required fields
    const submitButton = screen.getByText(/record payment/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/lease or tenant is required/i)).toBeInTheDocument();
      expect(
        screen.getByText(/amount must be greater than 0/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/payment date is required/i)
      ).toBeInTheDocument();
    });
  });

  it("should validate amount is greater than 0", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const amountInput = screen.getByLabelText(/amount/i);
    fireEvent.change(amountInput, { target: { value: "0" } });

    const paymentDateInput = screen.getByLabelText(/payment date/i);
    fireEvent.change(paymentDateInput, { target: { value: "2024-02-01" } });

    const submitButton = screen.getByText(/record payment/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText(/amount must be greater than 0/i)
      ).toBeInTheDocument();
    });
  });

  it("should reset form when reset button is clicked", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    // Fill in some fields
    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const amountInput = screen.getByLabelText(/amount/i);
    fireEvent.change(amountInput, { target: { value: "1500" } });

    // Click reset
    const resetButton = screen.getByText(/reset/i);
    fireEvent.click(resetButton);

    // Check fields are cleared
    expect(leaseSelect).toHaveValue("");
    expect(amountInput).toHaveValue("");
  });

  it("should show lease details when lease is selected", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    await waitFor(() => {
      expect(screen.getByText(/john doe/i)).toBeInTheDocument();
      expect(screen.getByText(/123 main st/i)).toBeInTheDocument();
    });
  });

  it("should handle file upload", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/receipt/i)).toBeInTheDocument();
    });

    const file = new File(["receipt content"], "receipt.pdf", {
      type: "application/pdf",
    });
    const fileInput = screen.getByLabelText(/receipt/i);

    Object.defineProperty(fileInput, "files", {
      value: [file],
    });

    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByText(/receipt\.pdf/i)).toBeInTheDocument();
    });
  });

  it("should clear selected file when clear button is clicked", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/receipt/i)).toBeInTheDocument();
    });

    const file = new File(["receipt content"], "receipt.pdf", {
      type: "application/pdf",
    });
    const fileInput = screen.getByLabelText(/receipt/i);

    Object.defineProperty(fileInput, "files", {
      value: [file],
    });

    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByText(/receipt\.pdf/i)).toBeInTheDocument();
    });

    // Click clear button (X icon)
    const clearButton = screen.getByRole("button", { name: "" });
    fireEvent.click(clearButton);

    await waitFor(() => {
      expect(
        screen.queryByText(/receipt\.pdf/i)
      ).not.toBeInTheDocument();
      expect(
        screen.getByText(/click to upload receipt/i)
      ).toBeInTheDocument();
    });
  });

  it("should include receipt in form data when file is uploaded", async () => {
    const mockResponse = {
      success: true,
      data: { pytuid: "pyt_manual_123", status: "paid" },
    };

    mockPaymentService.recordManualPayment.mockResolvedValue(
      mockResponse as any
    );

    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const paymentMethodSelect = screen.getByLabelText(/payment method/i);
    fireEvent.change(paymentMethodSelect, { target: { value: "cash" } });

    const amountInput = screen.getByLabelText(/amount/i);
    fireEvent.change(amountInput, { target: { value: "1500" } });

    const paymentDateInput = screen.getByLabelText(/payment date/i);
    fireEvent.change(paymentDateInput, { target: { value: "2024-02-01" } });

    // Upload file
    const file = new File(["receipt content"], "receipt.pdf", {
      type: "application/pdf",
    });
    const fileInput = screen.getByLabelText(/receipt/i);
    Object.defineProperty(fileInput, "files", {
      value: [file],
    });
    fireEvent.change(fileInput);

    const submitButton = screen.getByText(/record payment/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPaymentService.recordManualPayment).toHaveBeenCalled();
      const formData = mockPaymentService.recordManualPayment.mock
        .calls[0][1] as FormData;
      expect(formData.get("receipt.file")).toBeTruthy();
    });
  });

  it("should convert dollar amount to cents", async () => {
    const mockResponse = {
      success: true,
      data: { pytuid: "pyt_manual_123", status: "paid" },
    };

    mockPaymentService.recordManualPayment.mockResolvedValue(
      mockResponse as any
    );

    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const paymentMethodSelect = screen.getByLabelText(/payment method/i);
    fireEvent.change(paymentMethodSelect, { target: { value: "cash" } });

    const amountInput = screen.getByLabelText(/amount/i);
    fireEvent.change(amountInput, { target: { value: "1234.56" } });

    const paymentDateInput = screen.getByLabelText(/payment date/i);
    fireEvent.change(paymentDateInput, { target: { value: "2024-02-01" } });

    const submitButton = screen.getByText(/record payment/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPaymentService.recordManualPayment).toHaveBeenCalled();
      const formData = mockPaymentService.recordManualPayment.mock
        .calls[0][1] as FormData;
      expect(formData.get("amount")).toBe("123456"); // $1234.56 = 123456 cents
    });
  });

  it("should handle payment recording error", async () => {
    const mockError = {
      response: {
        data: {
          message: "Invalid payment data",
        },
      },
    };

    mockPaymentService.recordManualPayment.mockRejectedValue(mockError);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const paymentMethodSelect = screen.getByLabelText(/payment method/i);
    fireEvent.change(paymentMethodSelect, { target: { value: "cash" } });

    const amountInput = screen.getByLabelText(/amount/i);
    fireEvent.change(amountInput, { target: { value: "1500" } });

    const paymentDateInput = screen.getByLabelText(/payment date/i);
    fireEvent.change(paymentDateInput, { target: { value: "2024-02-01" } });

    const submitButton = screen.getByText(/record payment/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPaymentService.recordManualPayment).toHaveBeenCalled();
    });
  });

  it("should disable form while recording payment", async () => {
    mockPaymentService.recordManualPayment.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 1000))
    );

    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const paymentMethodSelect = screen.getByLabelText(/payment method/i);
    fireEvent.change(paymentMethodSelect, { target: { value: "cash" } });

    const amountInput = screen.getByLabelText(/amount/i);
    fireEvent.change(amountInput, { target: { value: "1500" } });

    const paymentDateInput = screen.getByLabelText(/payment date/i);
    fireEvent.change(paymentDateInput, { target: { value: "2024-02-01" } });

    const submitButton = screen.getByText(/record payment/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/recording\.\.\./i)).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
    });
  });
});
