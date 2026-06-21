import React from "react";
import axiosService from "@configs/axios";
import MockAdapter from "axios-mock-adapter";
import { useSMSLogs } from "@hooks/useSMSLogs";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

describe("useSMSLogs", () => {
  let queryClient: QueryClient;
  let mock: MockAdapter;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    mock = new MockAdapter(axiosService.getInstance());
  });

  afterEach(() => {
    mock.restore();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it("should fetch SMS logs with pagination", async () => {
    const mockLogs = {
      items: [
        {
          smsuid: "sms-001",
          cuid: "test-cuid",
          recipientPhone: "+14155551234",
          messageType: "maintenance_update",
          status: "delivered",
          sentAt: "2026-06-13T14:14:00.000Z",
        },
        {
          smsuid: "sms-002",
          cuid: "test-cuid",
          recipientPhone: "+14155559999",
          messageType: "otp",
          status: "sent",
          sentAt: "2026-06-12T16:31:00.000Z",
        },
      ],
      pagination: {
        hasMoreResource: false,
        currentPage: 1,
        totalPages: 1,
        perPage: 10,
        total: 2,
      },
    };

    mock.onGet(/\/api\/v1\/subscriptions\/test-cuid\/sms-logs/).reply(200, {
      data: { success: true, data: mockLogs },
    });

    const { result } = renderHook(
      () => useSMSLogs("test-cuid", { page: 1, limit: 10 }),
      { wrapper }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data?.data.items).toHaveLength(2);
    expect(result.current.data?.data.pagination?.total).toBe(2);
    expect(result.current.isError).toBe(false);
  });

  it("should not fetch when cuid is empty", () => {
    const { result } = renderHook(
      () => useSMSLogs("", { page: 1, limit: 10 }),
      { wrapper }
    );
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("should handle API errors", async () => {
    mock.onGet(/\/api\/v1\/subscriptions\/test-cuid\/sms-logs/).reply(500, {
      success: false,
      message: "Internal server error",
    });

    const { result } = renderHook(
      () => useSMSLogs("test-cuid", { page: 1, limit: 10 }),
      { wrapper }
    );

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });
});
