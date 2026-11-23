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

describe("FinancialDetailsTab — yearly rent and bank transfer", () => {
  const formWithFees = (fees: Record<string, unknown>) => {
    const form = formWith("PID001", "NGN");
    form.values.fees = { ...form.values.fees, ...fees };
    return form;
  };

  it("shows the annual rent field and hides the due day for a yearly lease", () => {
    render(
      <FinancialDetailsTab
        leaseForm={formWithFees({
          paymentFrequency: "annual",
          annualRentAmount: 1200000,
          rentAmount: 100000,
        })}
        handleOnChange={jest.fn()}
      />
    );

    expect(document.getElementById("annualRentAmount")).toBeInTheDocument();
    expect(document.getElementById("rentAmount")).not.toBeInTheDocument();
    expect(document.getElementById("rentDueDay")).not.toBeInTheDocument();
    // Chosen on Lease Terms, which drives the dates too
    expect(document.getElementById("paymentFrequency")).not.toBeInTheDocument();
  });

  it("keeps the monthly rent and due day for a monthly lease", () => {
    render(
      <FinancialDetailsTab
        leaseForm={formWithFees({ paymentFrequency: "monthly" })}
        handleOnChange={jest.fn()}
      />
    );

    expect(document.getElementById("rentAmount")).toBeInTheDocument();
    expect(document.getElementById("rentDueDay")).toBeInTheDocument();
    expect(document.getElementById("annualRentAmount")).not.toBeInTheDocument();
  });

  it("asks for payment instructions only when rent is paid outside the app", () => {
    const { rerender } = render(
      <FinancialDetailsTab
        leaseForm={formWithFees({ acceptedPaymentMethod: "bank-transfer" })}
        handleOnChange={jest.fn()}
      />
    );
    expect(document.getElementById("paymentInstructions")).toBeInTheDocument();

    rerender(
      <FinancialDetailsTab
        leaseForm={formWithFees({ acceptedPaymentMethod: "auto-debit" })}
        handleOnChange={jest.fn()}
      />
    );
    expect(
      document.getElementById("paymentInstructions")
    ).not.toBeInTheDocument();

    // A card lease is paid online, so bank details don't belong on it
    rerender(
      <FinancialDetailsTab
        leaseForm={formWithFees({ acceptedPaymentMethod: "credit_card" })}
        handleOnChange={jest.fn()}
      />
    );
    expect(
      document.getElementById("paymentInstructions")
    ).not.toBeInTheDocument();
  });
});
