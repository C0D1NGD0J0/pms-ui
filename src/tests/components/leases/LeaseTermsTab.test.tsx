import React from "react";
import "@testing-library/jest-dom";
import { useForm } from "@mantine/form";
import { LeaseTypeEnum } from "@interfaces/lease.interface";
import { fireEvent, render, screen } from "@testing-library/react";
import { LeaseTermsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/LeaseTermsTab";

jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));
jest.mock("@leases/hooks/useLeaseTemplates", () => ({
  useLeaseTemplates: () => ({ data: [], isLoading: false }),
}));

const formWith = (type: LeaseTypeEnum, startDate: string) =>
  ({
    values: {
      type,
      templateType: "",
      duration: { startDate, endDate: "", moveInDate: "" },
    },
    errors: {},
    isTouched: () => false,
  }) as any;

const renderTab = (
  type: LeaseTypeEnum,
  startDate = "",
  isLimitedEdit = false
) =>
  render(
    <LeaseTermsTab
      leaseForm={formWith(type, startDate)}
      handleOnChange={jest.fn()}
      cuid="CUID001"
      isLimitedEdit={isLimitedEdit}
    />
  );

describe("LeaseTermsTab — minimum term hint", () => {
  it("names the earliest end date for a fixed-term lease (90 days)", () => {
    renderTab(LeaseTypeEnum.FIXED_TERM, "2026-10-31");

    expect(
      screen.getByText(
        "Earliest end date: Jan 29, 2027 — fixed-term leases run at least 90 days."
      )
    ).toBeInTheDocument();
  });

  it("names the earliest end date for a month-to-month lease (1 month)", () => {
    renderTab(LeaseTypeEnum.MONTH_TO_MONTH, "2026-10-01");

    expect(
      screen.getByText(
        "Earliest end date: Nov 1, 2026 — month-to-month leases run at least 1 month."
      )
    ).toBeInTheDocument();
  });

  it("explains the rule before a start date is picked", () => {
    renderTab(LeaseTypeEnum.FIXED_TERM);

    expect(
      screen.getByText(
        "Fixed-term leases run at least 90 days. Pick a start date first."
      )
    ).toBeInTheDocument();
  });

  it("hides the hint when the dates can't be edited", () => {
    renderTab(LeaseTypeEnum.FIXED_TERM, "2026-10-31", true);

    expect(screen.queryByText(/earliest end date/i)).not.toBeInTheDocument();
  });
});

describe("LeaseTermsTab — picked dates stay on the chosen day", () => {
  // The pickers open on the current month and disable past days, so pin "today"
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 20));
  });
  afterEach(() => jest.useRealTimers());

  // Regression: west of UTC, date-only strings were read as UTC and shown a day early
  function Harness() {
    const form = useForm<any>({
      initialValues: {
        type: LeaseTypeEnum.FIXED_TERM,
        templateType: "",
        duration: {
          startDate: "2026-10-31",
          endDate: "2027-10-30",
          moveInDate: "",
        },
      },
    });
    return (
      <LeaseTermsTab
        leaseForm={form}
        cuid="CUID001"
        handleOnChange={(value: string, field?: string) =>
          form.setFieldValue(field!, value)
        }
      />
    );
  }

  it("allows a move-in on the start date and shows the picked day", () => {
    render(<Harness />);

    expect(
      document.querySelector("#startDate .date-picker__value")
    ).toHaveTextContent("Oct 31, 2026");

    fireEvent.click(screen.getByText("Select move-in date (optional)"));
    expect(screen.getByLabelText("October 31, 2026")).not.toBeDisabled();
    fireEvent.click(screen.getByLabelText("Next"));
    expect(screen.getByLabelText("November 1, 2026")).not.toBeDisabled();
    fireEvent.click(screen.getByLabelText("November 2, 2026"));

    expect(
      document.querySelector("#moveInDate .date-picker__value")
    ).toHaveTextContent("Nov 2, 2026");
  });
});

describe("LeaseTermsTab — how often rent is paid", () => {
  let form: any;
  const onAutoAdjust = jest.fn();

  function Harness({
    type = LeaseTypeEnum.MONTH_TO_MONTH,
    paymentFrequency = "monthly",
    endDate = "",
    lateFeeType = "percentage",
    isLimitedEdit = false,
    annualRentAllowed = true,
  }: {
    type?: LeaseTypeEnum;
    paymentFrequency?: string;
    endDate?: string;
    lateFeeType?: string;
    isLimitedEdit?: boolean;
    annualRentAllowed?: boolean;
  }) {
    form = useForm<any>({
      initialValues: {
        type,
        templateType: "",
        duration: { startDate: "2026-11-01", endDate, moveInDate: "" },
        fees: {
          paymentFrequency,
          rentAmount: 1000,
          annualRentAmount: 0,
          lateFeeType,
        },
      },
    });
    return (
      <LeaseTermsTab
        leaseForm={form}
        cuid="CUID001"
        isLimitedEdit={isLimitedEdit}
        onAutoAdjust={onAutoAdjust}
        annualRentAllowed={annualRentAllowed}
        handleOnChange={(value: string, field?: string) =>
          form.setFieldValue(field!, value)
        }
      />
    );
  }

  beforeEach(() => onAutoAdjust.mockClear());

  const frequencySelect = () => document.getElementById("paymentFrequency")!;

  it("switching to yearly makes the lease fixed-term and reports what it changed", () => {
    render(<Harness />);

    fireEvent.click(frequencySelect());
    fireEvent.click(screen.getByRole("option", { name: "Yearly" }));

    expect(form.values.type).toBe(LeaseTypeEnum.FIXED_TERM);
    expect(form.values.fees.annualRentAmount).toBe(12000);
    expect(form.values.fees.lateFeeType).toBe("fixed");
    expect(onAutoAdjust).toHaveBeenCalledWith({
      annualRent: expect.stringContaining("Annual rent set to"),
      lateFeeFixed: "Late fee changed from a percentage to a fixed amount",
      fixedTerm: "Lease type changed from month-to-month to fixed-term",
    });
  });

  it("withdraws the annual rent entry when switched back to monthly", () => {
    render(<Harness />);

    fireEvent.click(frequencySelect());
    fireEvent.click(screen.getByRole("option", { name: "Yearly" }));
    fireEvent.click(frequencySelect());
    fireEvent.click(screen.getByRole("option", { name: "Monthly" }));

    expect(onAutoAdjust).toHaveBeenLastCalledWith({ annualRent: null });
  });

  it("offers only fixed-term for a yearly lease", () => {
    render(
      <Harness type={LeaseTypeEnum.FIXED_TERM} paymentFrequency="annual" />
    );

    fireEvent.click(document.getElementById("leaseType")!);
    expect(
      screen.queryByRole("option", { name: "Month to Month" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Fixed Term" })
    ).toBeInTheDocument();
  });

  it("still offers month-to-month for a monthly lease", () => {
    render(
      <Harness type={LeaseTypeEnum.FIXED_TERM} paymentFrequency="monthly" />
    );

    fireEvent.click(document.getElementById("leaseType")!);
    expect(
      screen.getByRole("option", { name: "Month to Month" })
    ).toBeInTheDocument();
  });

  it("suggests a 12-month end date and applies it only when asked", () => {
    render(
      <Harness
        type={LeaseTypeEnum.FIXED_TERM}
        paymentFrequency="annual"
        endDate="2027-03-01"
      />
    );

    expect(
      screen.getByText(
        /Earliest end date: Oct 31, 2027 — leases paid yearly run at least 12 months/
      )
    ).toBeInTheDocument();
    expect(form.values.duration.endDate).toBe("2027-03-01");

    fireEvent.click(screen.getByRole("button", { name: "Use Oct 31, 2027" }));

    expect(form.values.duration.endDate).toBe("2027-10-31");
    expect(
      screen.queryByRole("button", { name: /Use Oct 31, 2027/ })
    ).not.toBeInTheDocument();
  });

  it("doesn't ask how often rent is paid outside markets that pay yearly", () => {
    render(<Harness annualRentAllowed={false} />);

    expect(document.getElementById("paymentFrequency")).not.toBeInTheDocument();
  });

  it("still shows a lease that's already paid yearly, wherever the property is", () => {
    render(
      <Harness
        type={LeaseTypeEnum.FIXED_TERM}
        paymentFrequency="annual"
        annualRentAllowed={false}
      />
    );

    expect(frequencySelect()).toBeInTheDocument();
  });

  it("locks how often rent is paid on a lease that can only be partly edited", () => {
    render(<Harness paymentFrequency="annual" isLimitedEdit />);

    expect(frequencySelect()).toBeDisabled();
  });
});
