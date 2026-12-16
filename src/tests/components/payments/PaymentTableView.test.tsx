import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { formatCurrency } from "@utils/currencyMapper";
import { PaymentTableView } from "@app/(protectedRoutes)/payments/[cuid]/components/PaymentTableView";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const payment = (pytuid: string, currency: string, baseAmount: number) =>
  ({
    pytuid,
    property: "12 Admiralty Way",
    tenant: { fullName: "Ada Obi" },
    status: "pending",
    paymentType: "rent",
    baseAmount,
    currency,
    dueDate: "2026-12-01",
  }) as any;

describe("PaymentTableView — currencies", () => {
  it("keeps naira and USD charges of one property in separate totals", () => {
    render(
      <PaymentTableView
        payments={[
          payment("P1", "NGN", 250000000),
          payment("P2", "NGN", 250000000),
          payment("P3", "USD", 8000000),
        ]}
        isLoading={false}
        cuid="NG_CUID_0001"
        currency="NGN"
        pagination={{ current: 1, pageSize: 10, total: 3, onChange: jest.fn() }}
        filterOptions={[]}
        searchOpts={{ value: "", onChange: jest.fn() }}
        handleSortByChange={jest.fn()}
      />
    );

    expect(
      screen.getByText(formatCurrency(500000000, "NGN"))
    ).toBeInTheDocument();
    expect(
      screen.getByText(formatCurrency(8000000, "USD"))
    ).toBeInTheDocument();
    expect(
      screen.queryByText(formatCurrency(508000000, "NGN"))
    ).not.toBeInTheDocument();

    // Both rows are the same property; the USD one says so
    expect(document.body.textContent?.includes("12 Admiralty Way (USD)")).toBe(
      true
    );
    expect(document.body.textContent?.includes("12 Admiralty Way (NGN)")).toBe(
      false
    );
  });
});
