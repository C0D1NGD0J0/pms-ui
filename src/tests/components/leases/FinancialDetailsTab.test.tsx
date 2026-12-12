import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { FinancialDetailsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/FinancialDetailsTab";

let mockAccountCurrency = "CAD";
// The facility wallet (a plan feature) stays off in these tests
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({ hasFeature: () => false }),
}));
jest.mock("@hooks/useFacility", () => ({
  usePropertyFacility: () => ({ data: undefined }),
}));
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { client: { cuid: "CUID000001" } } }),
}));
jest.mock(
  "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/useGetClientDetails",
  () => ({
    useGetClientDetails: () => ({
      data: { settings: { defaultCurrency: mockAccountCurrency } },
    }),
  })
);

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

describe("FinancialDetailsTab — USD on a naira account", () => {
  beforeEach(() => {
    mockAccountCurrency = "NGN";
  });
  afterEach(() => {
    mockAccountCurrency = "CAD";
  });

  const nairaForm = (fees: Record<string, unknown>) => {
    const form = formWith("PID001", "NGN");
    form.values.fees = { ...form.values.fees, ...fees };
    return form;
  };
  const currencyInput = () =>
    document.querySelector('input[name="fees.currency"]') as HTMLInputElement;

  it("lets the landlord pick naira or USD for rent paid outside the app", () => {
    render(
      <FinancialDetailsTab
        leaseForm={nairaForm({ acceptedPaymentMethod: "bank-transfer" })}
        handleOnChange={jest.fn()}
        canChooseCurrency
      />
    );

    expect(currencyInput()).toHaveAttribute("type", "hidden");
    expect(currencyInput()).toHaveValue("NGN");
    expect(
      screen.getByText(/USD is available for rent paid outside the app/)
    ).toBeInTheDocument();
  });

  it("keeps the currency read-only for automatic debit, which is naira only", () => {
    render(
      <FinancialDetailsTab
        leaseForm={nairaForm({ acceptedPaymentMethod: "auto-debit" })}
        handleOnChange={jest.fn()}
        canChooseCurrency
      />
    );

    expect(currencyField()).toBeDisabled();
  });

  it("keeps the currency read-only on a renewal", () => {
    render(
      <FinancialDetailsTab
        leaseForm={nairaForm({ acceptedPaymentMethod: "bank-transfer" })}
        handleOnChange={jest.fn()}
      />
    );

    expect(currencyField()).toBeDisabled();
  });

  it("switches a USD lease back to naira when automatic debit is chosen", () => {
    const form = nairaForm({
      acceptedPaymentMethod: "bank-transfer",
      currency: "USD",
    });
    render(
      <FinancialDetailsTab
        leaseForm={form}
        handleOnChange={jest.fn()}
        canChooseCurrency
      />
    );

    fireEvent.click(document.getElementById("paymentMethod")!);
    const autoDebit = screen
      .getAllByRole("option")
      .find((option) => /auto/i.test(option.textContent ?? ""))!;
    fireEvent.click(autoDebit);

    expect(form.setFieldValue).toHaveBeenCalledWith("fees.currency", "NGN");
  });

  it("never offers USD on a non-naira account", () => {
    mockAccountCurrency = "CAD";
    render(
      <FinancialDetailsTab
        leaseForm={nairaForm({ acceptedPaymentMethod: "bank-transfer" })}
        handleOnChange={jest.fn()}
        canChooseCurrency
      />
    );

    expect(currencyField()).toBeDisabled();
  });
});
