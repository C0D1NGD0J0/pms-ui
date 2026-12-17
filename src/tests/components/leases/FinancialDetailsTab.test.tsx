import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { FinancialDetailsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/FinancialDetailsTab";

let mockAccountCurrency = "CAD";
// The facility wallet (a plan feature) stays off in these tests
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({ hasFeature: () => false }),
}));
jest.mock("@hooks/useFacilityAccess", () => ({
  useFacilityAccess: () => ({ walletOn: false }),
}));
jest.mock("@hooks/useFacility", () => ({
  usePropertyFacility: () => ({ data: undefined }),
}));
// The bank-transfer fee comes from the API's plans; null while they load
let mockBankTransferFee: {
  percentRate: number;
  capCents: number | null;
} | null = { percentRate: 1.5, capCents: 1200 };
jest.mock(
  "@app/(protectedRoutes)/leases/[cuid]/hooks/useBankTransferFee",
  () => ({
    useBankTransferFee: () => mockBankTransferFee,
  })
);
// The lease form reads the payment account status from the signed-in user
const mockAuth = { user: { client: { cuid: "CUID000001" } } as any };
jest.mock("@store/auth.store", () => ({ useAuth: () => mockAuth }));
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

describe("FinancialDetailsTab — bank-transfer fee payer", () => {
  const formWithMethod = (acceptedPaymentMethod: string) => {
    const form = formWith("PID001", "USD");
    form.values.fees = { ...form.values.fees, acceptedPaymentMethod };
    return form;
  };
  const feePayerField = () => document.getElementById("processingFeePayer");
  const feePayerLabel = () =>
    document.querySelector('label[for="processingFeePayer"]');

  beforeEach(() => {
    mockBankTransferFee = { percentRate: 1.5, capCents: 1200 };
  });

  it("shows the same bank fee when the tenant pays it", () => {
    const form = formWithMethod("auto-debit");
    form.values.fees = { ...form.values.fees, processingFeePayer: "tenant" };
    render(<FinancialDetailsTab leaseForm={form} handleOnChange={jest.fn()} />);

    expect(feePayerLabel()).toHaveTextContent(/1\.5%.*\$12\.00/);
  });

  it("shows the rate and cap the API reports, not a copy in the app", () => {
    mockBankTransferFee = { percentRate: 1.75, capCents: 1500 };
    render(
      <FinancialDetailsTab
        leaseForm={formWithMethod("auto-debit")}
        handleOnChange={jest.fn()}
      />
    );

    expect(feePayerLabel()).toHaveTextContent(/1\.75%.*\$15\.00/);
  });

  it("leaves out the cap when the API reports none", () => {
    mockBankTransferFee = { percentRate: 1.5, capCents: null };
    render(
      <FinancialDetailsTab
        leaseForm={formWithMethod("auto-debit")}
        handleOnChange={jest.fn()}
      />
    );

    expect(feePayerLabel()).toHaveTextContent(/1\.5%/);
    expect(feePayerLabel()).not.toHaveTextContent(/max/);
  });

  it("shows a plain label until the fee has loaded", () => {
    mockBankTransferFee = null;
    render(
      <FinancialDetailsTab
        leaseForm={formWithMethod("auto-debit")}
        handleOnChange={jest.fn()}
      />
    );

    expect(feePayerLabel()).not.toHaveTextContent(/%/);
    expect(feePayerField()).toBeInTheDocument();
  });

  it("shows the fee payer control only for auto-debit leases", () => {
    const { rerender } = render(
      <FinancialDetailsTab
        leaseForm={formWithMethod("auto-debit")}
        handleOnChange={jest.fn()}
      />
    );
    expect(feePayerField()).toBeInTheDocument();
    expect(feePayerLabel()).toHaveTextContent(/1\.5%.*\$12\.00/);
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

  it("never offers the bank fee on a naira account, which auto-debits by card", () => {
    mockAccountCurrency = "NGN";
    render(
      <FinancialDetailsTab
        leaseForm={formWithMethod("auto-debit")}
        handleOnChange={jest.fn()}
      />
    );

    expect(feePayerField()).not.toBeInTheDocument();
    mockAccountCurrency = "CAD";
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
    mockAuth.user = { client: { cuid: "CUID000001" } };
  });

  it("warns when the payment account can't charge and pay out yet", () => {
    mockAuth.user = {
      client: { cuid: "CUID000001" },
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
      client: { cuid: "CUID000001" },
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
