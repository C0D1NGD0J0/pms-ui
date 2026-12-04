import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { FinancialDetailsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/FinancialDetailsTab";

// The lease form reads the payment account status from the signed-in user
const mockAuth = { user: null as any };
jest.mock("@store/auth.store", () => ({ useAuth: () => mockAuth }));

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

describe("FinancialDetailsTab — bank-transfer fee payer", () => {
  const formWithMethod = (acceptedPaymentMethod: string) => {
    const form = formWith("PID001", "USD");
    form.values.fees = { ...form.values.fees, acceptedPaymentMethod };
    return form;
  };
  const feePayerField = () => document.getElementById("processingFeePayer");

  it("shows the lower $12 cap when the tenant pays the bank fee", () => {
    const form = formWithMethod("auto-debit");
    form.values.fees = { ...form.values.fees, processingFeePayer: "tenant" };
    render(<FinancialDetailsTab leaseForm={form} handleOnChange={jest.fn()} />);

    expect(
      screen.getByText("Bank-transfer fee (1.25%, max $12.00)")
    ).toBeInTheDocument();
  });

  it("shows the fee payer control only for auto-debit leases", () => {
    const { rerender } = render(
      <FinancialDetailsTab
        leaseForm={formWithMethod("auto-debit")}
        handleOnChange={jest.fn()}
      />
    );
    expect(feePayerField()).toBeInTheDocument();
    // Rate and cap come from BANK_TRANSFER_FEE, not the translation
    expect(
      screen.getByText("Bank-transfer fee (1.25%, max $15.00)")
    ).toBeInTheDocument();
    // Defaults to the landlord when the lease has no value yet
    expect(feePayerField()).toHaveTextContent("Landlord pays");
    expect(
      screen.getByText("Card fees are always deducted from your payout.")
    ).toBeInTheDocument();

    rerender(
      <FinancialDetailsTab
        leaseForm={formWithMethod("credit_card")}
        handleOnChange={jest.fn()}
      />
    );
    expect(feePayerField()).not.toBeInTheDocument();

    rerender(
      <FinancialDetailsTab
        leaseForm={formWithMethod("cash")}
        handleOnChange={jest.fn()}
      />
    );
    expect(feePayerField()).not.toBeInTheDocument();
  });

  it("sets fees.processingFeePayer when the tenant is chosen", () => {
    const handleOnChange = jest.fn();
    render(
      <FinancialDetailsTab
        leaseForm={formWithMethod("auto-debit")}
        handleOnChange={handleOnChange}
      />
    );

    fireEvent.click(feePayerField()!);
    fireEvent.click(screen.getByRole("option", { name: "Tenant pays" }));

    expect(handleOnChange).toHaveBeenCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({ value: "tenant" }),
      }),
      "fees.processingFeePayer"
    );
  });
});

describe("FinancialDetailsTab — auto-debit needs payment setup", () => {
  const autoDebitForm = () => {
    const form = formWith("PID001", "USD");
    form.values.fees = {
      ...form.values.fees,
      acceptedPaymentMethod: "auto-debit",
    };
    return form;
  };
  const warning = () => screen.queryByText(/Finish payment setup/);

  afterEach(() => {
    mockAuth.user = null;
  });

  it("warns when the payment account can't charge and pay out yet", () => {
    mockAuth.user = {
      paymentProcessor: { chargesEnabled: true, payoutsEnabled: false },
    };
    render(
      <FinancialDetailsTab
        leaseForm={autoDebitForm()}
        handleOnChange={jest.fn()}
      />
    );

    expect(warning()).toBeInTheDocument();
  });

  it("shows no warning once payment setup is finished", () => {
    mockAuth.user = {
      paymentProcessor: { chargesEnabled: true, payoutsEnabled: true },
    };
    render(
      <FinancialDetailsTab
        leaseForm={autoDebitForm()}
        handleOnChange={jest.fn()}
      />
    );

    expect(warning()).not.toBeInTheDocument();
  });
});
