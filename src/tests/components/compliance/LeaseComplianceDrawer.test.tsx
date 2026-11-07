import messages from "@src/i18n/messages/en.json";
import { fireEvent, render, screen } from "@testing-library/react";
import { LeaseComplianceDrawer } from "@components/Compliance/LeaseComplianceDrawer";
import { usePropertyCompliance } from "@app/(protectedRoutes)/properties/[cuid]/hooks/queries";

jest.mock("@app/(protectedRoutes)/properties/[cuid]/hooks/queries", () => ({
  usePropertyCompliance: jest.fn(),
}));

jest.mock("@components/Icon", () => ({ Icon: () => <i /> }));

// The panel has its own tests — here we only check what it is given
jest.mock("@components/Compliance/ComplianceDrawer", () => ({
  ComplianceDrawer: ({
    isOpen,
    onClose,
    data,
  }: {
    isOpen: boolean;
    onClose: () => void;
    data: Record<string, unknown>;
  }) =>
    isOpen ? (
      <div data-testid="compliance-drawer">
        <pre data-testid="drawer-data">{JSON.stringify(data)}</pre>
        <button onClick={onClose}>close drawer</button>
      </div>
    ) : null,
}));

const mockUsePropertyCompliance = usePropertyCompliance as jest.Mock;

const ontario = {
  isSupported: true,
  jurisdiction: { name: "Ontario", legislation: "Residential Tenancies Act" },
  rentGuideline: { year: 2026, guidelinePercentage: 2.1 },
  rentIncreaseRules: { noticePeriodDays: 90, noticeForm: "N1" },
  forms: [{ code: "N1", name: "Notice of Rent Increase" }],
};

const openButton = () =>
  screen.queryByRole("button", { name: messages.compliance.open });

describe("LeaseComplianceDrawer", () => {
  beforeEach(() => jest.clearAllMocks());

  it("looks up compliance for the selected property", () => {
    mockUsePropertyCompliance.mockReturnValue({ data: undefined });

    render(<LeaseComplianceDrawer cuid="client-123" pid="property-1" />);

    expect(mockUsePropertyCompliance).toHaveBeenCalledWith(
      "client-123",
      "property-1"
    );
  });

  it("renders nothing until a property is chosen", () => {
    mockUsePropertyCompliance.mockReturnValue({ data: undefined });

    const { container } = render(<LeaseComplianceDrawer cuid="client-123" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing for an unsupported jurisdiction", () => {
    mockUsePropertyCompliance.mockReturnValue({ data: { isSupported: false } });

    const { container } = render(
      <LeaseComplianceDrawer cuid="client-123" pid="property-1" />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("opens the drawer with the jurisdiction's details and no rent math", () => {
    mockUsePropertyCompliance.mockReturnValue({ data: ontario });
    render(<LeaseComplianceDrawer cuid="client-123" pid="property-1" />);

    expect(screen.queryByTestId("compliance-drawer")).not.toBeInTheDocument();
    fireEvent.click(openButton()!);

    const data = JSON.parse(screen.getByTestId("drawer-data").textContent!);
    expect(data).toEqual({
      jurisdictionName: "Ontario",
      legislation: "Residential Tenancies Act",
      guidelineYear: 2026,
      guidelinePercentage: 2.1,
      noticePeriodDays: 90,
      noticeForm: "N1",
      forms: ontario.forms,
    });
  });

  it("closes the drawer", () => {
    mockUsePropertyCompliance.mockReturnValue({ data: ontario });
    render(<LeaseComplianceDrawer cuid="client-123" pid="property-1" />);

    fireEvent.click(openButton()!);
    fireEvent.click(screen.getByText("close drawer"));

    expect(screen.queryByTestId("compliance-drawer")).not.toBeInTheDocument();
    expect(openButton()).toBeInTheDocument();
  });
});
