import React from "react";
import { act } from "@testing-library/react";
import { maintenanceService } from "@services/maintenance";
import { renderHook, waitFor } from "@testing-library/react";
import { EventTypes, events } from "@services/events/eventSystem";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useMaintenanceList } from "@app/(protectedRoutes)/service_requests/[cuid]/hooks/useMaintenanceList";

jest.mock("@services/maintenance");
const mockMaintenanceService = maintenanceService as jest.Mocked<
  typeof maintenanceService
>;

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = "QueryWrapper";
  return QueryWrapper;
};

const TEST_CUID = "pm-client-002";

describe("useMaintenanceList — MAINTENANCE_UPDATED SSE integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    events.clearAllHandlers();

    mockMaintenanceService.listRequests.mockResolvedValue({
      data: { items: [], pagination: { total: 0, page: 1, limit: 10 } },
    } as any);

    mockMaintenanceService.getStats.mockResolvedValue({
      data: { total: 0, open: 0, inProgress: 0, completed: 0 },
    } as any);
  });

  afterEach(() => {
    events.clearAllHandlers();
  });

  it("refetches listRequests when MAINTENANCE_UPDATED event fires", async () => {
    renderHook(() => useMaintenanceList(TEST_CUID), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(mockMaintenanceService.listRequests).toHaveBeenCalledTimes(1);
    });

    act(() => {
      events.publish(EventTypes.MAINTENANCE_UPDATED, null);
    });

    await waitFor(() => {
      expect(mockMaintenanceService.listRequests).toHaveBeenCalledTimes(2);
    });
  });

  it("refetches getStats when MAINTENANCE_UPDATED event fires", async () => {
    renderHook(() => useMaintenanceList(TEST_CUID), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(mockMaintenanceService.getStats).toHaveBeenCalledTimes(1);
    });

    act(() => {
      events.publish(EventTypes.MAINTENANCE_UPDATED, null);
    });

    await waitFor(() => {
      expect(mockMaintenanceService.getStats).toHaveBeenCalledTimes(2);
    });
  });

  it("does not fetch when cuid is empty", () => {
    renderHook(() => useMaintenanceList(""), { wrapper: createWrapper() });
    expect(mockMaintenanceService.listRequests).not.toHaveBeenCalled();
    expect(mockMaintenanceService.getStats).not.toHaveBeenCalled();
  });
});
