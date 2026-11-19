import messages from "@src/i18n/messages/en.json";
import { fireEvent, render, screen } from "@testing-library/react";
import type { IReportListItem } from "@interfaces/report.interface";
import { useReportsList } from "@app/(protectedRoutes)/reports/[cuid]/hooks/queries/useReportsList";
import { RecentReportsTable } from "@app/(protectedRoutes)/reports/[cuid]/components/RecentReportsTable";

jest.mock(
  "@app/(protectedRoutes)/reports/[cuid]/hooks/queries/useReportsList",
  () => ({ useReportsList: jest.fn() })
);
jest.mock(
  "@app/(protectedRoutes)/reports/[cuid]/hooks/mutations/useDeleteReport",
  () => ({
    useDeleteReport: () => ({ deleteReport: jest.fn(), isDeleting: false }),
  })
);
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@services/report", () => ({
  reportService: { getReportStatus: jest.fn() },
}));
jest.mock("@components/DocumentPreview", () => ({ PreviewModal: () => null }));

const mockUseReportsList = useReportsList as jest.Mock;

const buildReport = (
  overrides: Partial<IReportListItem> = {}
): IReportListItem =>
  ({
    _id: "report-1",
    createdAt: "2026-11-01T10:00:00.000Z",
    period: "monthly",
    status: "completed",
    sections: ["financial"],
    ...overrides,
  }) as IReportListItem;

const renderWithReports = (reports: IReportListItem[]) => {
  mockUseReportsList.mockReturnValue({
    reports,
    isLoading: false,
    pagination: { total: reports.length, perPage: 10 },
    page: 1,
    setPage: jest.fn(),
  });
  render(<RecentReportsTable cuid="client-123" />);
};

const aiInsightsButton = () =>
  screen.queryByRole("button", { name: messages.reports.generate.aiInsights });

describe("RecentReportsTable — AI Insights", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows the AI Insights button for a completed report with a summary", () => {
    renderWithReports([buildReport({ aiSummary: "Occupancy is up 4%." })]);

    expect(aiInsightsButton()).toBeInTheDocument();
  });

  it("hides the button when the report has no summary", () => {
    renderWithReports([buildReport({ aiSummary: undefined })]);

    expect(aiInsightsButton()).not.toBeInTheDocument();
  });

  it("hides the button until the report has completed", () => {
    renderWithReports([
      buildReport({ status: "processing", aiSummary: "Not ready yet" }),
    ]);

    expect(aiInsightsButton()).not.toBeInTheDocument();
  });

  it("opens the summary, keeping its line breaks, and closes it", () => {
    const summary = "Occupancy is up 4%.\nTwo leases expire next month.";
    renderWithReports([buildReport({ aiSummary: summary })]);

    fireEvent.click(aiInsightsButton()!);

    const summaryText = screen.getByText(
      (_content, element) =>
        element?.classList.contains("report-ai-summary") === true &&
        element.textContent === summary
    );
    expect(summaryText).toBeInTheDocument();

    // The header X is also named "Close"; use the footer button, the one with visible text
    const footerClose = screen
      .getAllByRole("button", { name: messages.common.actions.close })
      .find((button) => button.textContent === messages.common.actions.close);
    fireEvent.click(footerClose!);
    expect(
      screen.queryByText(/Two leases expire next month/)
    ).not.toBeInTheDocument();
  });
});
