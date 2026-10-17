import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useVisitorRequestsLogic } from "@app/(protectedRoutes)/visitor_requests/[cuid]/hooks/useVisitorRequestsLogic";

const CUID = "client-abc";

jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return { ...actual, use: jest.fn(() => ({ cuid: CUID })) };
});

jest.mock("@hooks/useTour", () => ({ useTour: jest.fn() }));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({
    isStaff: true,
    isAdmin: false,
    isManager: false,
    inDepartment: (departments: string[]) => departments.includes("security"),
  }),
}));

jest.mock("@services/property", () => ({
  propertyService: { getClientProperties: jest.fn() },
}));

jest.mock("@services/guestPass", () => ({
  guestPassService: {
    getMyPasses: jest.fn(),
    getExpectedVisitors: jest.fn(),
    getStats: jest.fn(),
    getCheckInProperties: jest.fn(),
  },
}));

import { propertyService } from "@services/property";
import { guestPassService } from "@services/guestPass";

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
}

describe("useVisitorRequestsLogic — check-in property dropdown", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (guestPassService.getMyPasses as jest.Mock).mockResolvedValue({
      data: { passes: [] },
    });
    (guestPassService.getExpectedVisitors as jest.Mock).mockResolvedValue({
      data: { passes: [] },
    });
    (guestPassService.getStats as jest.Mock).mockResolvedValue({ data: {} });
    (guestPassService.getCheckInProperties as jest.Mock).mockResolvedValue({
      success: true,
      data: [{ pid: "PID-ASSIGNED", name: "Maple Court" }],
    });
  });

  it("lists only the properties the guard can check visitors in at", async () => {
    const { result } = renderHook(
      () =>
        useVisitorRequestsLogic({ params: Promise.resolve({ cuid: CUID }) }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() =>
      expect(result.current.checkInPropertyOptions).toEqual([
        { value: "PID-ASSIGNED", label: "Maple Court" },
      ])
    );
    expect(guestPassService.getCheckInProperties).toHaveBeenCalledWith(CUID);
    expect(propertyService.getClientProperties).not.toHaveBeenCalled();
  });
});
