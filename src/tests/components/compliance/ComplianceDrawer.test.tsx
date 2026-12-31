import { render, screen } from "@testing-library/react";
import { ComplianceDrawer } from "@components/Compliance";

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string, vars?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      title: "Compliance",
      currentRent: "Current rent",
      maxAllowed: "Max allowed rent",
      exceeds: "Proposed rent exceeds the guideline.",
      noticeRequired: "Notice required",
      noticeDays: `${vars?.days} days' notice`,
      guideline: `Rent guideline ${vars?.year}`,
      form: "Form",
      forms: "Government forms",
      disclaimer: "Not legal advice.",
    };
    return map[key] ?? key;
  },
}));

jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));

jest.mock("@components/Icon", () => ({
  Icon: () => <i />,
}));

describe("ComplianceDrawer", () => {
  it("renders jurisdiction, guideline, notice rules and forms", () => {
    render(
      <ComplianceDrawer
        isOpen
        onClose={jest.fn()}
        data={{
          jurisdictionName: "Ontario",
          legislation: "Residential Tenancies Act, 2006 (RTA)",
          guidelineYear: 2026,
          guidelinePercentage: 2.1,
          noticePeriodDays: 90,
          noticeForm: "N1",
          forms: [
            {
              code: "N1",
              name: "Notice of Rent Increase",
              url: "https://example.gov/n1.pdf",
              description: "90-day notice",
              context: "rentIncrease",
            },
          ],
        }}
      />
    );

    expect(screen.getByText("Ontario")).toBeInTheDocument();
    // Guideline figure renders the number and "%" as separate spans
    expect(screen.getByText("2.1")).toBeInTheDocument();
    // "N1" appears as the notice-form chip and the form badge
    expect(screen.getAllByText("N1").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("link", { name: /Notice of Rent Increase/ })
    ).toHaveAttribute("href", "https://example.gov/n1.pdf");
  });

  it("shows the exceeds-guideline alert when proposed rent is over the max", () => {
    render(
      <ComplianceDrawer
        isOpen
        onClose={jest.fn()}
        data={{
          jurisdictionName: "Ontario",
          currentRent: 200000,
          maxAllowedRent: 204200,
          proposedRent: 210000,
          currency: "CAD",
        }}
      />
    );

    expect(
      screen.getByText("Proposed rent exceeds the guideline.")
    ).toBeInTheDocument();
  });

  it("omits the exceeds alert when proposed rent is within the guideline", () => {
    render(
      <ComplianceDrawer
        isOpen
        onClose={jest.fn()}
        data={{
          jurisdictionName: "Ontario",
          currentRent: 200000,
          maxAllowedRent: 204200,
          proposedRent: 203000,
          currency: "CAD",
        }}
      />
    );

    expect(
      screen.queryByText("Proposed rent exceeds the guideline.")
    ).not.toBeInTheDocument();
  });
});
