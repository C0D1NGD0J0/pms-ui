import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { LeaseOverviewCards } from "@app/(protectedRoutes)/leases/[cuid]/components/LeaseOverviewCards";

const baseProps = {
  startDate: "2026-03-15",
  endDate: "2028-03-14",
  rentAmount: 10000000,
  securityDeposit: 5000000,
  currency: "NGN",
  rentDueDay: 1,
};

describe("LeaseOverviewCards — rent card", () => {
  it("shows the monthly rent and its due day for a monthly lease", () => {
    render(<LeaseOverviewCards {...baseProps} />);

    expect(screen.getByText("Due on 1st of month")).toBeInTheDocument();
    expect(
      screen.queryByText("Due once a year, on the lease start date anniversary")
    ).not.toBeInTheDocument();
  });

  it("shows the yearly amount and a yearly due note for a lease paid yearly", () => {
    render(<LeaseOverviewCards {...baseProps} annualRentAmount={120000000} />);

    expect(
      screen.getByText("Due once a year, on the lease start date anniversary")
    ).toBeInTheDocument();
    expect(screen.getByText(/ \/ year$/)).toBeInTheDocument();
    expect(screen.queryByText("Due on 1st of month")).not.toBeInTheDocument();
  });
});
