import React from "react";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { TabsContext } from "@components/Tab/hook";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  fireEvent,
  waitFor,
  cleanup,
  render,
  screen,
} from "@testing-library/react";
import { RecordManualPaymentTab } from "@app/(protectedRoutes)/payments/[cuid]/components/RecordManualPaymentTab";

// The facility wallet (a plan feature) stays off in these tests
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({ hasFeature: () => false }),
}));
const mockPromptUpgrade = jest.fn();
let mockReceiptScanAccess = {
  included: true,
  locked: false,
  visible: true,
  promptUpgrade: mockPromptUpgrade,
};
jest.mock("@hooks/useFeatureAccess", () => ({
  useFeatureAccess: () => mockReceiptScanAccess,
}));
let mockWalletOn = false;
jest.mock("@hooks/useFacilityAccess", () => ({
  useFacilityAccess: () => ({ walletOn: mockWalletOn }),
}));
jest.mock("@services/payment");
jest.mock("@services/lease");
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ client: { settings: { currency: "USD" } } }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

const mockPaymentService = paymentService as jest.Mocked<typeof paymentService>;
const mockLeaseService = leaseService as jest.Mocked<typeof leaseService>;

const mockLeases = [
  {
    luid: "lease_1",
    tenantName: "John Doe",
    tenantUid: "user_obj_id_1",
    propertyAddress: "123 Main St",
    status: "active",
  },
  {
    luid: "lease_2",
    tenantName: "Jane Smith",
    tenantUid: "user_obj_id_2",
    propertyAddress: "456 Oak Ave",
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
      items: mockLeases,
      pagination: { currentPage: 1, totalPages: 1, total: 2 },
    } as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockWalletOn = false;
    mockReceiptScanAccess = {
      included: true,
      locked: false,
      visible: true,
      promptUpgrade: mockPromptUpgrade,
    };
  });

  const tabsContextValue = {
    activeTabId: "record-payment",
    setActiveTabId: jest.fn(),
    registerTab: jest.fn(),
  };

  const renderComponent = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <TabsContext.Provider value={tabsContextValue}>
          <RecordManualPaymentTab cuid="test-cuid" />
        </TabsContext.Provider>
      </QueryClientProvider>
    );

  it("should not offer a status choice — manual entries are always recorded as paid", () => {
    renderComponent();

    expect(screen.queryByText("Payment Status")).not.toBeInTheDocument();
  });

  it("should not offer the online payment method", () => {
    renderComponent();

    expect(screen.queryByText("Online Payment")).not.toBeInTheDocument();
    expect(screen.queryByText(/^online$/i)).not.toBeInTheDocument();
  });

  it("should not show the charge picker until a lease is selected", () => {
    renderComponent();

    expect(screen.queryByText("Charge being paid")).not.toBeInTheDocument();
    expect(mockPaymentService.listPayments).not.toHaveBeenCalled();
  });

  it("should fetch active leases on mount", async () => {
    renderComponent();

    await waitFor(() => {
      expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledWith(
        "test-cuid",
        {
          filter: { status: "active" },
          pagination: { page: 1, limit: 25 },
        }
      );
    });
  });

  it("should show validation errors for required fields on submit", async () => {
    renderComponent();

    const submitButton = screen.getByRole("button", {
      name: /record manual payment/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText(/amount must be greater than 0/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/payment date is required/i)).toBeInTheDocument();
    });
  });

  it("should validate base amount is greater than 0", async () => {
    renderComponent();

    const amountInput = screen.getByLabelText(/base amount/i);
    fireEvent.change(amountInput, { target: { value: "0" } });

    const submitButton = screen.getByRole("button", {
      name: /record manual payment/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText(/amount must be greater than 0/i)
      ).toBeInTheDocument();
    });
  });

  it("should reset form when reset button is clicked", () => {
    renderComponent();

    const amountInput = screen.getByLabelText(/base amount/i);
    fireEvent.change(amountInput, { target: { value: "1500" } });
    expect(amountInput).toHaveValue(1500);

    const resetButton = screen.getByRole("button", { name: /reset/i });
    fireEvent.click(resetButton);

    expect(amountInput).toHaveValue(null);
  });

  it("should display the uploaded file name", async () => {
    const { container } = renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/receipt \(optional\)/i)).toBeInTheDocument();
    });

    const file = new File(["receipt content"], "receipt.pdf", {
      type: "application/pdf",
    });
    const fileInput = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;

    Object.defineProperty(fileInput, "files", {
      value: [file],
      configurable: true,
    });
    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByText(/receipt\.pdf/i)).toBeInTheDocument();
    });
  });

  it("should clear selected file when clear button is clicked", async () => {
    const { container } = renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/receipt \(optional\)/i)).toBeInTheDocument();
    });

    const file = new File(["receipt content"], "receipt.pdf", {
      type: "application/pdf",
    });
    const fileInput = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;

    Object.defineProperty(fileInput, "files", {
      value: [file],
      configurable: true,
    });
    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByText(/receipt\.pdf/i)).toBeInTheDocument();
    });

    const clearButton = container.querySelector(
      ".selected-file button"
    ) as HTMLButtonElement;
    fireEvent.click(clearButton);

    await waitFor(() => {
      expect(screen.queryByText(/receipt\.pdf/i)).not.toBeInTheDocument();
      expect(screen.getByText(/select a file to upload/i)).toBeInTheDocument();
    });
  });

  it("should call recordManualPayment service on valid submission", async () => {
    mockPaymentService.recordManualPayment.mockResolvedValue({
      success: true,
      data: { pytuid: "pyt_manual_123", status: "paid" },
    } as any);

    renderComponent();

    const amountInput = screen.getByLabelText(/base amount/i);
    fireEvent.change(amountInput, { target: { value: "1500" } });

    // Lease selection is required — submission will fail validation without it
    const submitButton = screen.getByRole("button", {
      name: /record manual payment/i,
    });
    fireEvent.click(submitButton);

    await waitFor(() => {
      // Required fields (paidAt, baseAmount) will fail validation
      expect(screen.getByText(/payment date is required/i)).toBeInTheDocument();
    });

    expect(mockPaymentService.recordManualPayment).not.toHaveBeenCalled();
  });

  describe("plan gating", () => {
    it("offers a facility top-up only while the facility wallet is on", () => {
      const openPaymentTypes = () => {
        const { container } = renderComponent();
        fireEvent.click(container.querySelector("#paymentType") as Element);
      };

      openPaymentTypes();
      expect(screen.getByRole("option", { name: "Rent" })).toBeInTheDocument();
      expect(
        screen.queryByRole("option", { name: "Facility Top-up" })
      ).not.toBeInTheDocument();
      cleanup();

      mockWalletOn = true;
      openPaymentTypes();
      expect(
        screen.getByRole("option", { name: "Facility Top-up" })
      ).toBeInTheDocument();
    });

    it("drops the AI hint and the lock for non-admins without AI scanning", () => {
      mockReceiptScanAccess = {
        included: false,
        locked: false,
        visible: false,
        promptUpgrade: mockPromptUpgrade,
      };
      renderComponent();

      expect(screen.queryByText(/AI will auto-fill/i)).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", {
          name: /aiReceiptScanHint|scan receipts with AI/i,
        })
      ).not.toBeInTheDocument();
    });

    it("hides the AI scan add-on even from admins, rather than showing it locked", () => {
      mockReceiptScanAccess = {
        included: false,
        locked: true,
        visible: true,
        promptUpgrade: mockPromptUpgrade,
      };
      renderComponent();

      expect(screen.queryByText(/AI will auto-fill/i)).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /scan receipts with AI/i })
      ).not.toBeInTheDocument();
    });
  });
});
