import React from "react";
import "@testing-library/jest-dom";
import { render } from "@testing-library/react";
import { FinancialDetailsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/FinancialDetailsTab";

const formWith = (pid: string, currency: string) =>
  ({
    values: {
      property: { pid },
      fees: {
        rentAmount: 0,
        securityDeposit: 0,
        rentDueDay: 1,
        currency,
        acceptedPaymentMethod: "",
        lateFeeAmount: 0,
        lateFeeDays: 0,
        lateFeeType: "fixed",
        lateFeePercentage: 0,
      },
    },
    errors: {},
    isTouched: () => false,
    setFieldValue: jest.fn(),
  }) as any;

const currencyField = () =>
  document.getElementById("currency") as HTMLInputElement;

describe("FinancialDetailsTab — currency", () => {
  it("shows the property's currency read-only, since the API always uses it", () => {
    render(
      <FinancialDetailsTab
        leaseForm={formWith("PID001", "CAD")}
        handleOnChange={jest.fn()}
      />
    );

    expect(currencyField()).toBeDisabled();
    expect(currencyField()).toHaveValue("CAD - Canadian Dollar");
  });

  it("stays read-only before a property is picked, without a misleading default", () => {
    render(
      <FinancialDetailsTab
        leaseForm={formWith("", "USD")}
        handleOnChange={jest.fn()}
      />
    );

    expect(currencyField()).toBeDisabled();
    expect(currencyField()).toHaveValue("");
    expect(currencyField()).toHaveAttribute(
      "placeholder",
      "Set from the property"
    );
  });
});
