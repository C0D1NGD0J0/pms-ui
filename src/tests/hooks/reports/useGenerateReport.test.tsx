import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGenerateReport } from "@app/(protectedRoutes)/reports/[cuid]/hooks/mutations/useGenerateReport";

const mockOpenNotification = jest.fn();
const mockGenerateReport = jest.fn();
const mockGetReportStatus = jest.fn();
const mockUnsub = jest.fn();

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));
jest.mock("@services/report", () => ({
  reportService: {
    generateReport: (...a: any[]) => mockGenerateReport(...a),
    getReportStatus: (...a: any[]) => mockGetReportStatus(...a),
  },
}));
jest.mock("@services/events/eventSystem", () => ({
  EventTypes: { REPORT_READY: "REPORT_READY" },
  events: {
    subscribe: () => mockUnsub,
  },
}));
jest.mock("@utils/constants", () => ({
  REPORT_QUERY_KEYS: {
    reportStatus: (cuid: string, reportId: string) => [
      "reportStatus",
      cuid,
      reportId,
    ],
    listReports: (cuid: string) => ["listReports", cuid],
  },
}));
jest.mock("@utils/helpers", () => ({
  getApiErrorMessage: (_e: any, d: string) => d,
}));

const CUID = "CLIENT_1";

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("useGenerateReport", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("queues a report then polls to completion and toasts ready", async () => {
    mockGenerateReport.mockResolvedValue({ data: { reportId: "R1" } });
    mockGetReportStatus.mockResolvedValue({ data: { status: "completed" } });

    const { result } = renderHook(() => useGenerateReport(CUID), { wrapper });

    await act(async () => {
      result.current.generate({ period: "last_30_days", sections: [] } as any);
    });

    // queued toast on mutation success
    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "info",
        "reportQueued",
        "reportQueuedDesc"
      )
    );

    // polling sees "completed" → ready toast
    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "success",
        "reportReady",
        "reportReadyDesc"
      )
    );
    expect(mockGetReportStatus).toHaveBeenCalledWith(CUID, "R1");
    // SSE subscription was set up and torn down on terminal state
    expect(mockUnsub).toHaveBeenCalled();
  });

  it("toasts failure when the report fails", async () => {
    mockGenerateReport.mockResolvedValue({ data: { reportId: "R2" } });
    mockGetReportStatus.mockResolvedValue({ data: { status: "failed" } });

    const { result } = renderHook(() => useGenerateReport(CUID), { wrapper });
    await act(async () => {
      result.current.generate({ period: "last_30_days", sections: [] } as any);
    });

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "generationFailed",
        "generationFailedDesc"
      )
    );
  });

  it("surfaces an error toast when generation request fails", async () => {
    mockGenerateReport.mockRejectedValue(new Error("boom"));

    const { result } = renderHook(() => useGenerateReport(CUID), { wrapper });
    await act(async () => {
      result.current.generate({ period: "last_30_days", sections: [] } as any);
    });

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "generateFailed",
        "generateFailedDesc"
      )
    );
  });
});
