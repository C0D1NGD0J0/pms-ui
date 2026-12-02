import React from "react";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import { PaymentTab } from "@app/(protectedRoutes)/client/[cuid]/account_settings/components/tabs/PaymentTab";

// ── Shared mock references ─────────────────────────────────────────────────
const mockHandleEnablePayments = jest.fn();
const mockHandleCompleteKYC = jest.fn();
const mockHandleUpdateAccount = jest.fn();
const mockHandleViewDashboard = jest.fn();
const mockDetectLocation = jest.fn();

// ── Mock dependencies ──────────────────────────────────────────────────────
jest.mock("@hooks/useCurrentUser");
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@hooks/useGeolocation", () => ({
  useGeolocation: () => ({
    detectLocation: mockDetectLocation,
    isDetecting: false,
    error: null,
  }),
  toIsoCountryCode: (v: string) => v,
}));
// Mock the hook so mutations don't throw; lets us test component behavior in isolation
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/usePaymentSetup",
  () => ({
    usePaymentSetup: () => ({
      handleEnablePayments: mockHandleEnablePayments,
      handleCompleteKYC: mockHandleCompleteKYC,
      handleUpdateAccount: mockHandleUpdateAccount,
      handleViewDashboard: mockHandleViewDashboard,
      isLoading: false,
      isUpdating: false,
      isViewingDashboard: false,
    }),
  })
);

// Which payout setup the account uses; Stripe by default
let mockPayoutAccount: {
  provider: string | null;
  account: any;
  isLoading: boolean;
} = {
  provider: "stripe",
  account: null,
  isLoading: false,
};
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/usePayoutBankAccount",
  () => ({
    usePayoutAccount: () => mockPayoutAccount,
    usePayoutBanks: () => ({
      bankOptions: [{ value: "058", label: "Guaranty Trust Bank" }],
      isLoading: false,
    }),
    useResolvedAccountName: () => ({
      accountName: null,
      isChecking: false,
      errorMessage: null,
    }),
    useSavePayoutBankAccount: () => ({
      saveBankAccount: jest.fn(),
      isSaving: false,
    }),
  })
);

const mockUseCurrentUser = useCurrentUser as jest.MockedFunction<
  typeof useCurrentUser
>;
const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;

describe("PaymentTab", () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockPayoutAccount = { provider: "stripe", account: null, isLoading: false };
    mockUseUnifiedPermissions.mockReturnValue({
      isSuperAdmin: true,
      isManagerOrAbove: true,
      isStaffOrAbove: true,
      isOwner: jest.fn(),
      can: jest.fn(),
    } as any);

    // Default: location detection succeeds with US
    mockDetectLocation.mockResolvedValue({
      location: "United States",
      countryCode: "US",
    });
  });

  // ── Permission checks ────────────────────────────────────────────────────

  describe("Permission checks", () => {
    it("should show access restricted for non-super admins", () => {
      mockUseUnifiedPermissions.mockReturnValue({
        isSuperAdmin: false,
        isManagerOrAbove: false,
        isStaffOrAbove: false,
        isOwner: jest.fn(),
        can: jest.fn(),
      } as any);

      mockUseCurrentUser.mockReturnValue({
        user: { email: "user@example.com", cuid: "test-cuid" } as any,
        refreshUser: jest.fn(),
        isLoading: false,
      } as any);

      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("Access Restricted")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Only account owners can manage payment processing setup."
        )
      ).toBeInTheDocument();
    });
  });

  // ── No Payment Processor state ───────────────────────────────────────────

  describe("No Payment Processor state", () => {
    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({
        user: {
          email: "user@example.com",
          cuid: "test-cuid",
          paymentProcessor: undefined,
        } as any,
        refreshUser: jest.fn(),
        isLoading: false,
      } as any);
    });

    it("should render enable online payments heading and description", () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      // h3 and button span both contain this text — assert via heading role
      expect(
        screen.getByRole("heading", { name: "Enable Online Payments" })
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Connect your payment account to start collecting rent automatically"
        )
      ).toBeInTheDocument();
    });

    it("should show benefits section", () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("BENEFITS")).toBeInTheDocument();
      expect(
        screen.getByText("Automatic rent collection on due dates")
      ).toBeInTheDocument();
      expect(screen.getByText("Secure payment processing")).toBeInTheDocument();
    });

    it("should show country confirmation step after clicking Enable Online Payments", async () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      fireEvent.click(
        screen.getByRole("button", { name: /Enable Online Payments/i })
      );

      // Wait for async detectLocation to resolve and React to re-render
      await waitFor(() => {
        expect(screen.getByText("Confirm your country")).toBeInTheDocument();
      });
      expect(
        screen.getByRole("button", { name: /Confirm & Enable/i })
      ).toBeInTheDocument();
    });

    it("should call handleEnablePayments with email and detected country on confirm", async () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      // Step 1: click Enable Online Payments
      fireEvent.click(
        screen.getByRole("button", { name: /Enable Online Payments/i })
      );

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /Confirm & Enable/i })
        ).toBeInTheDocument();
      });

      // Step 2: confirm location
      fireEvent.click(
        screen.getByRole("button", { name: /Confirm & Enable/i })
      );

      await waitFor(() => {
        expect(mockHandleEnablePayments).toHaveBeenCalledWith(
          "user@example.com",
          "US"
        );
      });
    });
  });

  // ── Needs Onboarding state ───────────────────────────────────────────────

  describe("Needs Onboarding state", () => {
    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({
        user: {
          email: "user@example.com",
          cuid: "test-cuid",
          paymentProcessor: {
            isSetup: true,
            chargesEnabled: false,
            payoutsEnabled: false,
            needsOnboarding: true,
          },
        } as any,
        refreshUser: jest.fn(),
        isLoading: false,
      } as any);
    });

    it("should render verification required UI", () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("Verification Required")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Complete account verification to activate payment processing"
        )
      ).toBeInTheDocument();
    });

    it("should show required information section", () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("REQUIRED INFORMATION")).toBeInTheDocument();
      expect(screen.getByText("Business information")).toBeInTheDocument();
      expect(screen.getByText("Tax ID (EIN or SSN)")).toBeInTheDocument();
    });

    it("should call handleCompleteKYC when Complete Verification is clicked", async () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      fireEvent.click(
        screen.getByRole("button", { name: /Complete Verification/i })
      );

      await waitFor(() => {
        expect(mockHandleCompleteKYC).toHaveBeenCalled();
      });
    });
  });

  // ── Active Payment Processor state ──────────────────────────────────────

  describe("Active Payment Processor state", () => {
    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({
        user: {
          email: "user@example.com",
          cuid: "test-cuid",
          paymentProcessor: {
            isSetup: true,
            chargesEnabled: true,
            payoutsEnabled: true,
            needsOnboarding: false,
            accountId: "acct_1T8NiTPwh03BZHli",
            onboardedAt: "2025-01-15T10:00:00.000Z",
          },
        } as any,
        refreshUser: jest.fn(),
        isLoading: false,
      } as any);
      // Account details come from the payout-account endpoint
      mockPayoutAccount = {
        provider: "stripe",
        isLoading: false,
        account: {
          provider: "stripe",
          accountIdLast4: "ZHli",
          chargesEnabled: true,
          payoutsEnabled: true,
          onboardedAt: "2025-01-15T10:00:00.000Z",
          bank: null,
        },
      };
    });

    it("should render active status UI", () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("Payment Processing Active")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Your account is verified and ready to collect rent online"
        )
      ).toBeInTheDocument();
    });

    it("should show capabilities section", () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("CAPABILITIES")).toBeInTheDocument();
      expect(screen.getByText("KYC Verified")).toBeInTheDocument();
      expect(screen.getByText("Charges Enabled")).toBeInTheDocument();
      expect(screen.getByText("Payouts Enabled")).toBeInTheDocument();
    });

    it("should show account details with obfuscated account ID", () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("ACCOUNT DETAILS")).toBeInTheDocument();
      expect(screen.getByText("Payout Account ID")).toBeInTheDocument();
      // Last 4 chars of "acct_1T8NiTPwh03BZHli"
      expect(screen.getByText("••••ZHli")).toBeInTheDocument();
      expect(screen.getByText("Verified On")).toBeInTheDocument();
    });

    it("should call handleViewDashboard when View Payment Dashboard is clicked", async () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      fireEvent.click(
        screen.getByRole("button", { name: /View Payment Dashboard/i })
      );

      await waitFor(() => {
        expect(mockHandleViewDashboard).toHaveBeenCalled();
      });
    });

    it("should call handleUpdateAccount when Update Account is clicked", async () => {
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      fireEvent.click(screen.getByRole("button", { name: /Update Account/i }));

      await waitFor(() => {
        expect(mockHandleUpdateAccount).toHaveBeenCalled();
      });
    });

    it("should show payouts pending when payoutsEnabled is false", () => {
      mockUseCurrentUser.mockReturnValue({
        user: {
          email: "user@example.com",
          cuid: "test-cuid",
          paymentProcessor: {
            isSetup: true,
            chargesEnabled: true,
            payoutsEnabled: false,
            needsOnboarding: false,
          },
        } as any,
        refreshUser: jest.fn(),
        isLoading: false,
      } as any);

      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("Payouts Pending")).toBeInTheDocument();
    });
  });

  describe("Bank payout (Nigerian) account", () => {
    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({
        user: { email: "pm@example.com", cuid: "test-cuid" } as any,
        refreshUser: jest.fn(),
        isLoading: false,
      } as any);
    });

    it("shows the bank account form instead of Stripe setup when nothing is set up", () => {
      mockPayoutAccount = {
        provider: "paystack",
        account: null,
        isLoading: false,
      };
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(
        screen.getByText("Bank account for rent payouts")
      ).toBeInTheDocument();
      expect(screen.getByText("Save bank account")).toBeInTheDocument();
      expect(
        screen.queryByText("Enable Online Payments")
      ).not.toBeInTheDocument();
    });

    it("shows the saved bank, the refund setting and the vendor note once set up", () => {
      mockPayoutAccount = {
        provider: "paystack",
        isLoading: false,
        account: {
          provider: "paystack",
          accountIdLast4: "1234",
          chargesEnabled: true,
          payoutsEnabled: true,
          onboardedAt: "2026-11-20T10:00:00.000Z",
          bank: {
            bankName: "Guaranty Trust Bank",
            accountName: "ADEBAYO TOLU",
            accountNumberLast4: "6789",
          },
        },
      };
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(screen.getByText("Guaranty Trust Bank")).toBeInTheDocument();
      expect(screen.getByText("••••6789")).toBeInTheDocument();
      expect(screen.getByText("Change bank account")).toBeInTheDocument();
      expect(screen.getByText("DEPOSIT REFUND APPROVAL")).toBeInTheDocument();
      expect(
        screen.getByText(/Paying vendors by bank transfer/)
      ).toBeInTheDocument();
      expect(
        screen.queryByText("View Payment Dashboard")
      ).not.toBeInTheDocument();
    });

    it("shows a loading state while the payout setup is being checked", () => {
      mockPayoutAccount = { provider: null, account: null, isLoading: true };
      render(<PaymentTab cuid="test-cuid" />, { wrapper });

      expect(
        screen.getByText("Loading payment information...")
      ).toBeInTheDocument();
    });
  });
});
