import React from "react";
import { propertyService } from "@services/property";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGetAllProperties } from "@app/(protectedRoutes)/properties/[cuid]/hooks/queries/useGetAllProperties";

jest.mock("@services/property");
const mockPropertyService = propertyService as jest.Mocked<
  typeof propertyService
>;

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = "QueryWrapper";
  return QueryWrapper;
};

describe("useGetAllProperties", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should fetch properties for given client", async () => {
    const mockProperties = {
      items: [
        { pid: "prop-1", name: "Property 1" },
        { pid: "prop-2", name: "Property 2" },
      ],
      pagination: { total: 2, page: 1, limit: 5 },
    };

    mockPropertyService.getClientProperties.mockResolvedValue(
      mockProperties as any
    );

    const { result } = renderHook(() => useGetAllProperties("client-123"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.properties).toHaveLength(2);
    });

    expect(result.current.totalCount).toBe(2);
  });

  it("should return empty array when no properties", async () => {
    mockPropertyService.getClientProperties.mockResolvedValue({
      items: [],
      pagination: { total: 0, page: 1, limit: 5 },
    } as any);

    const { result } = renderHook(() => useGetAllProperties("client-123"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.properties).toEqual([]);
    });

    expect(result.current.totalCount).toBe(0);
  });
});
