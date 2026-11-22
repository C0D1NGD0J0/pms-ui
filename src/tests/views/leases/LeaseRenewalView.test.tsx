import { fireEvent, render, screen } from "@testing-library/react";
import { LeaseRenewalView } from "@app/(protectedRoutes)/leases/[cuid]/[luid]/renew/view";

jest.mock("next/navigation", () => ({
  usePathname: () => "/leases/CLIENT000001/LEASE0000001/renew",
  useRouter: () => ({ push: jest.fn() }),
}));

// The tabs are full form sections; the view only decides whether they're editable
jest.mock("@leases/components", () => ({
  LeaseTermsTab: () => <input aria-label="lease-terms-field" />,
  FinancialDetailsTab: () => <input aria-label="financial-field" />,
  AdditionalTermsTab: () => <input aria-label="additional-field" />,
  RenewalSummaryCard: () => <div>summary</div>,
  ScheduleRenewalModal: () => null,
  AutoAdjustmentsConfirmModal: () => null,
}));
jest.mock("@components/Accordion", () => ({
  AccordionContainer: ({
    items,
  }: {
    items: { id: string; content: any }[];
  }) => (
    <div>
      {items.map((item) => (
        <section key={item.id} data-testid={`section-${item.id}`}>
          {item.content}
        </section>
      ))}
    </div>
  ),
}));

const renewalInitialValues = {
  leaseNumber: "L-2026-001",
  duration: { startDate: "2027-01-01", endDate: "2027-12-31" },
  fees: { rentAmount: 1600 },
} as any;

const renderView = (
  isDraftRenewal: boolean,
  initialValues = renewalInitialValues
) => {
  const handlers = {
    handleCreateRenewal: jest.fn(),
    handleApproveRenewal: jest.fn(),
    handleCancel: jest.fn(),
  };
  render(
    <LeaseRenewalView
      cuid="CLIENT000001"
      luid="LEASE0000001"
      renewalInitialValues={initialValues}
      isSubmitting={false}
      isDraftRenewal={isDraftRenewal}
      {...handlers}
    />
  );
  return handlers;
};

describe("LeaseRenewalView", () => {
  it("reviews a draft renewal read-only with an Approve action", () => {
    const { handleApproveRenewal, handleCancel } = renderView(true);

    expect(screen.queryByText("Schedule Renewal")).not.toBeInTheDocument();
    expect(screen.getByText(/ready for review/)).toBeInTheDocument();
    expect(
      screen.getByTestId("section-lease-terms").firstElementChild
    ).toHaveAttribute("inert");

    fireEvent.click(screen.getByText("Approve Renewal"));
    expect(handleApproveRenewal).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(handleCancel).toHaveBeenCalled();
  });

  it("keeps the editable schedule flow for an active lease", () => {
    renderView(false);

    expect(screen.getByText("Schedule Renewal")).toBeInTheDocument();
    expect(screen.queryByText("Approve Renewal")).not.toBeInTheDocument();
    expect(
      screen.getByTestId("section-lease-terms").firstElementChild
    ).not.toHaveAttribute("inert");
  });

  // Regression: an invalid submit used to only console.error, so the click looked dead
  it("says what's wrong when scheduling fails validation", async () => {
    const { handleCreateRenewal } = renderView(false, {
      ...renewalInitialValues,
      fees: { rentAmount: 0 },
    });

    expect(
      screen.queryByText(/before you can schedule this renewal/)
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Schedule Renewal"));

    expect(
      await screen.findByText(/before you can schedule this renewal/)
    ).toBeInTheDocument();
    expect(handleCreateRenewal).not.toHaveBeenCalled();
  });
});
