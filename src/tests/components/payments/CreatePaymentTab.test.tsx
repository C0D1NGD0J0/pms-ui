import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CreatePaymentTab } from "@app/(protectedRoutes)/payments/[cuid]/components/CreatePaymentTab";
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
    property: { name: "123 Main St", unit: "1A" },
    fees: { monthlyRent: 150000 },
    status: "active",
  },
  {
    luid: "lease_2",
    tenant: { uid: "tenant_2", fullName: "Jane Smith" },
    property: { name: "456 Oak Ave" },
    fees: { monthlyRent: 200000 },
    status: "active",
  },
];

describe("CreatePaymentTab", () => {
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
        <CreatePaymentTab cuid="test-cuid" />
      </QueryClientProvider>
    );
  };

  it("should render the form with all fields", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/payment type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/due date/i)).toBeInTheDocument();
    expect(screen.getByText(/create payment request/i)).toBeInTheDocument();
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

  it("should create payment request successfully", async () => {
    const mockResponse = {
      success: true,
      data: { pytuid: "pyt_123", status: "pending" },
    };

    mockPaymentService.createRentPayment.mockResolvedValue(mockResponse as any);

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

    // Enter due date
    const dueDateInput = screen.getByLabelText(/due date/i);
    fireEvent.change(dueDateInput, { target: { value: "2024-02-01" } });

    // Submit form
    const submitButton = screen.getByText(/create payment request/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPaymentService.createRentPayment).toHaveBeenCalledWith(
        "test-cuid",
        expect.objectContaining({
          luid: "lease_1",
          tenant: "tenant_1",
          paymentType: "rent",
        })
      );
    });
  });

  it("should show validation errors for required fields", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    // Submit form without filling required fields
    const submitButton = screen.getByText(/create payment request/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/lease or tenant is required/i)).toBeInTheDocument();
      expect(screen.getByText(/due date is required/i)).toBeInTheDocument();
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

    const dueDateInput = screen.getByLabelText(/due date/i);
    fireEvent.change(dueDateInput, { target: { value: "2024-02-01" } });

    // Click reset
    const resetButton = screen.getByText(/reset/i);
    fireEvent.click(resetButton);

    // Check fields are cleared
    expect(leaseSelect).toHaveValue("");
    expect(dueDateInput).toHaveValue("");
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
      expect(screen.getByText(/\$1,500\.00/i)).toBeInTheDocument();
    });
  });

  it("should include daysLate in payload when provided", async () => {
    const mockResponse = {
      success: true,
      data: { pytuid: "pyt_123", status: "pending" },
    };

    mockPaymentService.createRentPayment.mockResolvedValue(mockResponse as any);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const dueDateInput = screen.getByLabelText(/due date/i);
    fireEvent.change(dueDateInput, { target: { value: "2024-02-01" } });

    const daysLateInput = screen.getByLabelText(/days late/i);
    fireEvent.change(daysLateInput, { target: { value: "5" } });

    const submitButton = screen.getByText(/create payment request/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPaymentService.createRentPayment).toHaveBeenCalledWith(
        "test-cuid",
        expect.objectContaining({
          daysLate: 5,
        })
      );
    });
  });

  it("should handle payment creation error", async () => {
    const mockError = {
      response: {
        data: {
          message: "Lease not found",
        },
      },
    };

    mockPaymentService.createRentPayment.mockRejectedValue(mockError);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const dueDateInput = screen.getByLabelText(/due date/i);
    fireEvent.change(dueDateInput, { target: { value: "2024-02-01" } });

    const submitButton = screen.getByText(/create payment request/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPaymentService.createRentPayment).toHaveBeenCalled();
    });
  });

  it("should disable form while creating payment", async () => {
    mockPaymentService.createRentPayment.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 1000))
    );

    renderComponent();

    await waitFor(() => {
      expect(screen.getByLabelText(/lease/i)).toBeInTheDocument();
    });

    const leaseSelect = screen.getByLabelText(/lease/i);
    fireEvent.change(leaseSelect, { target: { value: "lease_1" } });

    const dueDateInput = screen.getByLabelText(/due date/i);
    fireEvent.change(dueDateInput, { target: { value: "2024-02-01" } });

    const submitButton = screen.getByText(/create payment request/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/creating\.\.\./i)).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
    });
  });
});
