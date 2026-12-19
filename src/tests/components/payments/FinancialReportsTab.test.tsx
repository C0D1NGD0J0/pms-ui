// West of UTC, where "2026-12-01" parsed as a date is still November 30
process.env.TZ = "America/Toronto";

import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

const mockChartData: Record<string, unknown[]> = {};

jest.mock("@components/Charts", () => ({
  DEFAULT_COLOR_ARRAY: ["#111", "#222", "#333", "#444", "#555"],
  ChartContainer: ({ type, data }: { type: string; data: unknown[] }) => {
    mockChartData[type] = data;
    return null;
  },
}));

const novemberRent = {
  status: "paid",
  paymentType: "rent",
  baseAmount: 190000,
  processingFee: 0,
  paidAt: "2026-11-03T15:00:00.000Z",
};
let mockPayments: Record<string, unknown>[] = [novemberRent];

jest.mock("@hooks/usePaymentsList", () => ({
  usePaymentsList: () => ({ isLoading: false, payments: mockPayments }),
}));

jest.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: { data: { items: [] } }, isLoading: false }),
}));

import { FinancialReportsTab } from "@app/(protectedRoutes)/payments/[cuid]/components/FinancialReportsTab";

describe("FinancialReportsTab", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 18, 10) });
  });

  afterEach(() => {
    jest.useRealTimers();
    mockPayments = [novemberRent];
  });

  it("labels the last six months with their own names, not the month before", () => {
    render(<FinancialReportsTab cuid="CUID1" currency="CAD" />);

    const months = mockChartData.line as { name: string; income: number }[];
    expect(months.map((month) => month.name)).toEqual([
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ]);
    expect(months.find((month) => month.name === "Nov")?.income).toBe(1900);
  });

  it("counts this year's income net of refunds, like the Collected card", () => {
    mockPayments = [
      { ...novemberRent, refundAmount: 25000 },
      { ...novemberRent, paidAt: "2025-12-03T15:00:00.000Z" },
    ];
    render(<FinancialReportsTab cuid="CUID1" currency="CAD" />);

    const months = mockChartData.line as { name: string; income: number }[];
    expect(months.find((month) => month.name === "Nov")?.income).toBe(1650);
    expect(
      screen.getByText("Total Income (YTD)").closest("div")?.parentElement
    ).toHaveTextContent("C$1,650.00");
  });
});
