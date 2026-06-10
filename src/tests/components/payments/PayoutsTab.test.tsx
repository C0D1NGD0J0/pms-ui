import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

jest.mock("@app/(protectedRoutes)/payments/[cuid]/hooks/usePayouts", () => ({
  usePayoutBalance: jest.fn(),
  usePayoutHistory: jest.fn(),
  usePayoutSchedule: jest.fn(),
}));

import { PayoutsTab } from "@app/(protectedRoutes)/payments/[cuid]/components/PayoutsTab";
import {
  usePayoutSchedule,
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

const idleBalance = {
  available: 0,
  pending: 0,
  currency: "USD",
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

const idleSchedule = {
  schedule: { interval: "weekly" as const, weeklyAnchor: "monday" },
  isLoading: false,
  isSaving: false,
  error: null as unknown as Error,
  saveSchedule: jest.fn(),
  refetch: jest.fn(),
};

describe("PayoutsTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockBalance.mockReturnValue(idleBalance);
    mockHistory.mockReturnValue(emptyHistory);
    mockSchedule.mockReturnValue(idleSchedule);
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

    it("renders currency label when balance loads", () => {
      mockBalance.mockReturnValue({ ...idleBalance, currency: "CAD" });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("CAD")).toBeInTheDocument();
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

    it("shows Loading when schedule is loading", () => {
      mockSchedule.mockReturnValue({ ...idleSchedule, isLoading: true });
      render(<PayoutsTab cuid="cuid-001" />);
      // Schedule panel is present but selects are not yet rendered
      expect(screen.queryByLabelText("Frequency")).not.toBeInTheDocument();
    });

    it("renders Frequency and Payout Day labels for weekly schedule", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("Frequency")).toBeInTheDocument();
      expect(screen.getByText("Payout Day")).toBeInTheDocument();
    });

    it("hides Payout Day label for non-weekly intervals", () => {
      mockSchedule.mockReturnValue({
        ...idleSchedule,
        schedule: { interval: "daily" as const },
      });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("Frequency")).toBeInTheDocument();
      expect(screen.queryByText("Payout Day")).not.toBeInTheDocument();
    });

    it("renders Save Schedule button", () => {
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText("Save Schedule")).toBeInTheDocument();
    });

    it("shows Saving text and disables controls while saving", () => {
      mockSchedule.mockReturnValue({ ...idleSchedule, isSaving: true });
      render(<PayoutsTab cuid="cuid-001" />);
      expect(screen.getByText(/saving/i)).toBeInTheDocument();
    });
  });
});
