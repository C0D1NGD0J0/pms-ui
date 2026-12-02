import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

jest.mock("@app/(protectedRoutes)/payments/[cuid]/hooks/usePayouts", () => ({
  usePayoutBalance: jest.fn(),
  usePayoutHistory: jest.fn(),
  usePayoutSchedule: jest.fn(),
  useInstantPayout: jest.fn(),
}));

let mockPaymentProcessor: Record<string, unknown> = {
  isSetup: true,
  chargesEnabled: true,
};
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { paymentProcessor: mockPaymentProcessor } }),
}));

jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/usePayoutBankAccount",
  () => ({
    usePayoutAccount: () => ({
      provider: "paystack",
      isLoading: false,
      account: { bank: { accountNumberLast4: "6789" } },
    }),
  })
);

import { fireEvent } from "@testing-library/react";
import { PayoutsTab } from "@app/(protectedRoutes)/payments/[cuid]/components/PayoutsTab";
import {
  usePayoutSchedule,
  useInstantPayout,
  usePayoutBalance,
  usePayoutHistory,
} from "@app/(protectedRoutes)/payments/[cuid]/hooks/usePayouts";

const mockBalance = usePayoutBalance as jest.MockedFunction<
  typeof usePayoutBalance
>;
const mockHistory = usePayoutHistory as jest.MockedFunction<
  typeof usePayoutHistory
>;

const mockSchedule = usePayoutSchedule as jest.MockedFunction<
  typeof usePayoutSchedule
>;
const mockInstantPayout = useInstantPayout as jest.MockedFunction<
  typeof useInstantPayout
>;
const saveSchedule = jest.fn();
const requestInstantPayout = jest.fn();

const idleBalance = {
  available: 0,
  pending: 0,
  currency: "USD",
  instant: null as any,
  isLoading: false,
  error: null as unknown as Error,
  refetch: jest.fn(),
};

const emptyHistory = {
  payouts: [],
  hasMore: false,
  isLoading: false,
  error: null as unknown as Error,
  loadMore: jest.fn(),
  reset: jest.fn(),
  refetch: jest.fn(),
};

describe("PayoutsTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPaymentProcessor = { isSetup: true, chargesEnabled: true };
    mockBalance.mockReturnValue(idleBalance);
    mockHistory.mockReturnValue(emptyHistory);
    mockSchedule.mockReturnValue({
      schedule: { interval: "weekly", weeklyAnchor: "monday" },
      isLoading: false,
      isSaving: false,
      error: null,
      saveSchedule,
      refetch: jest.fn(),
    } as any);
    mockInstantPayout.mockReturnValue({
      requestInstantPayout,
      isPending: false,
    });
  });

  describe("bank payout (Nigerian) account", () => {
    beforeEach(() => {
      mockPaymentProcessor = {
        isSetup: true,
        chargesEnabled: true,
        provider: "paystack",
      };
    });

    it("explains rent goes straight to the bank and hides the Stripe payout views", () => {
      render(<PayoutsTab cuid="cuid-001" />);

      expect(
        screen.getByText("Rent goes straight to your bank")
      ).toBeInTheDocument();
      expect(screen.getByText(/ending 6789/)).toBeInTheDocument();
      expect(screen.queryByText("Available Balance")).not.toBeInTheDocument();
    });

    it("does not call the Stripe-only balance, history or schedule endpoints", () => {
      render(<PayoutsTab cuid="cuid-001" />);

      expect(mockBalance).toHaveBeenCalledWith("cuid-001", false);
      expect(mockHistory).toHaveBeenCalledWith("cuid-001", false);
      expect(mockSchedule).toHaveBeenCalledWith("cuid-001", false);
    });
  });

  describe("balance card", () => {
    it("renders balance section labels", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("Available Balance")).toBeInTheDocument();
      expect(screen.getByText("Pending Balance")).toBeInTheDocument();
    });

    it("hides amounts and shows Loading while balance is loading", () => {
      mockBalance.mockReturnValue({ ...idleBalance, isLoading: true });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(
        screen.queryByText("Funds being processed, not yet available")
      ).not.toBeInTheDocument();
    });

    it("shows error messages when balance request fails", () => {
      mockBalance.mockReturnValue({
        ...idleBalance,
        error: new Error("Network error"),
      });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getAllByText("Could not load balance")).toHaveLength(2);
    });

    it("renders formatted currency when balance loads", () => {
      mockBalance.mockReturnValue({ ...idleBalance, currency: "CAD" });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getAllByText("C$0.00")).toHaveLength(2);
    });

    it("renders the pending funds note", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(
        screen.getByText("Funds being processed, not yet available")
      ).toBeInTheDocument();
    });
  });

  describe("payout history", () => {
    it("renders history section title", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("Payout History")).toBeInTheDocument();
    });

    it("shows empty state when there are no payouts", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("No payouts yet")).toBeInTheDocument();
      expect(
        screen.getByText(/Payouts are sent automatically each week/)
      ).toBeInTheDocument();
    });

    it("shows error when history request fails", () => {
      mockHistory.mockReturnValue({
        ...emptyHistory,
        error: new Error("Failed to fetch"),
      });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(
        screen.getByText("Could not load payout history")
      ).toBeInTheDocument();
    });

    it("renders payout table when payouts exist", () => {
      mockHistory.mockReturnValue({
        ...emptyHistory,
        payouts: [
          {
            id: "po-001",
            amount: 10000,
            currency: "usd",
            status: "paid",
            createdAt: "2026-03-01T00:00:00Z",
            arrivalDate: "2026-03-03T00:00:00Z",
          },
        ],
      });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByRole("table")).toBeInTheDocument();
      expect(screen.getByText("Paid")).toBeInTheDocument();
    });

    it("renders all status variants correctly", () => {
      mockHistory.mockReturnValue({
        ...emptyHistory,
        payouts: [
          {
            id: "1",
            amount: 0,
            currency: "usd",
            status: "pending",
            createdAt: "",
            arrivalDate: "",
          },
          {
            id: "2",
            amount: 0,
            currency: "usd",
            status: "in_transit",
            createdAt: "",
            arrivalDate: "",
          },
          {
            id: "3",
            amount: 0,
            currency: "usd",
            status: "canceled",
            createdAt: "",
            arrivalDate: "",
          },
          {
            id: "4",
            amount: 0,
            currency: "usd",
            status: "failed",
            createdAt: "",
            arrivalDate: "",
          },
        ],
      });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("Pending")).toBeInTheDocument();
      expect(screen.getByText("In Transit")).toBeInTheDocument();
      expect(screen.getByText("Canceled")).toBeInTheDocument();
      expect(screen.getByText("Failed")).toBeInTheDocument();
    });
  });

  describe("payout schedule", () => {
    it("renders Payout Schedule panel header", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("Payout Schedule")).toBeInTheDocument();
    });

    it("renders schedule info note", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText(/Weekly payouts are free/)).toBeInTheDocument();
    });

    it("disables saving until a different weekday is picked", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(
        screen.getByRole("button", { name: /Save payout day/ })
      ).toBeDisabled();
    });

    it("allows saving when Stripe still reports an old daily schedule", () => {
      mockSchedule.mockReturnValue({
        schedule: { interval: "daily" },
        isLoading: false,
        isSaving: false,
        error: null,
        saveSchedule,
        refetch: jest.fn(),
      } as any);
      render(<PayoutsTab cuid="cuid-001" />);

      fireEvent.click(screen.getByRole("button", { name: /Save payout day/ }));

      expect(saveSchedule).toHaveBeenCalledWith("monday");
    });
  });

  describe("instant payout", () => {
    const eligibleQuote = {
      eligible: true,
      available: 100000,
      fee: 2500,
      net: 97500,
      currency: "usd",
    };

    it("is hidden when the balance has no instant quote", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.queryByText("Instant Payout")).not.toBeInTheDocument();
    });

    it("shows the Stripe amount, fee and net when eligible", () => {
      mockBalance.mockReturnValue({ ...idleBalance, instant: eligibleQuote });
      render(<PayoutsTab cuid="cuid-001" />);

      expect(screen.getByText("Instant Payout")).toBeInTheDocument();
      expect(screen.getByText("$1,000.00")).toBeInTheDocument();
      expect(screen.getByText("-$25.00")).toBeInTheDocument();
      expect(screen.getAllByText("$975.00").length).toBeGreaterThan(0);
    });

    it("explains when the payout is capped at Stripe's maximum", () => {
      mockBalance.mockReturnValue({
        ...idleBalance,
        instant: { ...eligibleQuote, capped: true },
      });
      render(<PayoutsTab cuid="cuid-001" />);

      expect(
        screen.getByText(/limited to 9,999 per payout/)
      ).toBeInTheDocument();
    });

    it("asks for confirmation before paying out", () => {
      mockBalance.mockReturnValue({ ...idleBalance, instant: eligibleQuote });
      render(<PayoutsTab cuid="cuid-001" />);

      fireEvent.click(screen.getByRole("button", { name: /Pay out now/ }));
      expect(requestInstantPayout).not.toHaveBeenCalled();

      fireEvent.click(
        screen.getByRole("button", { name: /Pay out \$975\.00/ })
      );
      expect(requestInstantPayout).toHaveBeenCalledTimes(1);
    });

    it("explains why instant payout is unavailable", () => {
      mockBalance.mockReturnValue({
        ...idleBalance,
        instant: {
          eligible: false,
          reason: "country_not_supported",
          available: 0,
          fee: 0,
          net: 0,
        },
      });
      render(<PayoutsTab cuid="cuid-001" />);

      expect(screen.queryByText("Instant Payout")).not.toBeInTheDocument();
      expect(
        screen.getByText(/not offered in your payout account's country/)
      ).toBeInTheDocument();
    });

    it("marks instant payouts and their fee in the history", () => {
      mockHistory.mockReturnValue({
        ...emptyHistory,
        payouts: [
          {
            id: "po-instant",
            amount: 97500,
            currency: "usd",
            status: "paid",
            method: "instant",
            applicationFeeAmount: 2500,
            createdAt: "2026-03-01T00:00:00Z",
            arrivalDate: "2026-03-01T00:00:00Z",
          },
        ],
      });
      render(<PayoutsTab cuid="cuid-001" />);

      expect(screen.getByText("Instant")).toBeInTheDocument();
      expect(screen.getByText("Fee $25.00")).toBeInTheDocument();
    });
  });
});
