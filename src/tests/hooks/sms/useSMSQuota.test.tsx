import React from "react";
import axiosService from "@configs/axios";
import MockAdapter from "axios-mock-adapter";
import { useSMSQuota } from "@hooks/useSMSQuota";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

describe("useSMSQuota", () => {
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

  it("should fetch SMS quota successfully", async () => {
    const mockQuota = {
      enabled: true,
      limit: 100,
      quotaUsed: 42,
      remainingQuota: 58,
      percentUsed: 42,
      resetDate: "2026-07-15T00:00:00.000Z",
    };

    mock.onGet("/api/v1/subscriptions/test-cuid/sms-quota").reply(200, {
      success: true,
      data: mockQuota,
    });

    const { result } = renderHook(() => useSMSQuota("test-cuid"), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockQuota);
    expect(result.current.isError).toBe(false);
  });

  it("should not fetch when cuid is empty", () => {
    const { result } = renderHook(() => useSMSQuota(""), { wrapper });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("should handle API errors", async () => {
    mock.onGet("/api/v1/subscriptions/test-cuid/sms-quota").reply(403, {
      success: false,
      message: "Only account owner can view SMS quota",
    });

    const { result } = renderHook(() => useSMSQuota("test-cuid"), { wrapper });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });
});
